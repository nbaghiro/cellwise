// The signed-in session in the app. On load and on every move to another screen it asks the API
// who is signed in. Signing in merges this browser's progress into the account, then the account's
// progress and settings show instead; signing out goes back to what this browser holds.
import type { User } from "@cellwise/contract";
import { createSignal } from "solid-js";
import { api, isApiError } from "../lib/api";
import { fromAccountKeyboard, localSync, toAccountKeyboard } from "../lib/sync";
import type { SyncStatus } from "../lib/sync";
import {
    account,
    applyAccountSettings,
    badgeCount,
    currentSync,
    fromRecords,
    mergeProgress,
    reloadLocalSettings,
    replaceProgress,
    setAccount,
    setPlanUnknown,
    storedKeyboard,
    toRecords,
    useSync,
} from "../state";
import type { Progress } from "../state";
import { createAccountSync } from "./account-sync";
import type { AccountSync } from "./account-sync";
import { authApi } from "./auth-api";
import { clearDelivered, dropOtherOutbox, dropOutbox, isEmpty, pendingFor } from "./outbox";

export type Notice =
    { readonly kind: "merged"; readonly badges: number } | { readonly kind: "expired" };

const [notice, setNotice] = createSignal<Notice | null>(null);
const [checked, setChecked] = createSignal(false);

/** The one notice the shell shows for the account, or null. */
export { notice };

export const dismissNotice = () => setNotice(null);

/** True once the first look at the session has answered, either way. */
export const sessionKnown = checked;

/** What the sync status says: nothing signed out. */
export const syncStatus = (): SyncStatus => currentSync().status();

let sync: AccountSync | null = null;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retryDelay = 2000;

const ignore = () => undefined;

const showAccount = (user: User) => {
    setAccount(user);
    applyAccountSettings({ keyboard: fromAccountKeyboard(user.keyboard), name: user.name });
};

function scheduleRetry(): void {
    if (retryTimer !== undefined) return;
    retryTimer = setTimeout(() => {
        retryTimer = undefined;
        flush().catch(ignore);
    }, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 60_000);
}

/** Back to this browser's own progress and settings. */
function endLocally(): void {
    sync = null;
    clearTimeout(retryTimer);
    retryTimer = undefined;
    useSync(localSync);
    setAccount(null);
    setPlanUnknown(false);
    reloadLocalSettings();
}

function expired(): void {
    if (account()) endLocally();
    setPlanUnknown(true);
    setNotice({ kind: "expired" });
}

function install(user: User): AccountSync {
    setPlanUnknown(false);
    const next = createAccountSync({
        account: user.id,
        expired,
        waiting: scheduleRetry,
        updated: showAccount,
    });
    sync = next;
    useSync(next);
    showAccount(user);
    return next;
}

/**
 * Sends what this browser holds to the account and shows the merged record. Returns how many
 * badges the browser's progress had earned when it reached the account, or null when it didn't.
 */
async function deliver(user: string, local: Progress, badges: number): Promise<number | null> {
    const s = sync;
    if (!s) return null;
    try {
        const merged = await api.progress.merge(toRecords(local));
        clearDelivered(user, local);
        if (s !== sync) return null;
        replaceProgress(fromRecords(merged));
        s.setStatus("saved");
        retryDelay = 2000;
        return badges;
    } catch (err) {
        if (s !== sync) return null;
        s.setStatus("pending");
        if (isApiError(err) && err.status === 401) expired();
        else scheduleRetry();
        return null;
    }
}

/** Sends anything waiting in this browser, and settings that failed to save. */
export async function flush(): Promise<void> {
    const s = sync;
    const user = account();
    if (!s || !user) return;
    const local = pendingFor(user.id);
    if (!isEmpty(local)) {
        await deliver(user.id, local, 0);
    } else if (s.status() === "pending") {
        const records = await s.pull();
        if (records && s === sync) {
            replaceProgress(fromRecords(records));
            s.setStatus("saved");
        }
    }
    if (s === sync) await s.retrySettings();
}

/**
 * Switches the app to a signed-in account. With `interactive`, which a sign-in on this page is, the
 * merge notice says how many badges this browser's progress brought along.
 */
export async function signedIn(user: User, created: boolean, interactive: boolean): Promise<void> {
    dropOtherOutbox(user.id);
    const local = pendingFor(user.id);
    const badges = sync ? 0 : badgeCount();
    const s = install(user);
    const os = storedKeyboard();
    if (created && os && toAccountKeyboard(os) !== user.keyboard)
        s.saveSettings({ keyboard: os }).catch(ignore);
    if (!isEmpty(local)) {
        replaceProgress(local);
        const kept = await deliver(user.id, local, badges);
        if (kept !== null && interactive) setNotice({ kind: "merged", badges: kept });
        if (kept === null && s === sync)
            replaceProgress(mergeProgress(local, fromRecords((await s.pull()) ?? [])));
    } else {
        const records = await s.pull();
        if (records && s === sync) replaceProgress(fromRecords(records));
    }
    if (notice()?.kind === "expired") setNotice(null);
}

const SIGNING_IN = "cellwise.signing-in";

/** Marks a sign-in that leaves the page, such as through Google, so its return shows the notice. */
export function markSigningIn(): void {
    try {
        sessionStorage.setItem(SIGNING_IN, "1");
    } catch {
        // Without session storage the merge notice just doesn't show.
    }
}

function takeSigningIn(): boolean {
    try {
        const marked = sessionStorage.getItem(SIGNING_IN) === "1";
        sessionStorage.removeItem(SIGNING_IN);
        return marked;
    } catch {
        return false;
    }
}

/** Asks the API who is signed in. Called on load and on each move to another screen. */
export async function checkSession(): Promise<void> {
    const returning = takeSigningIn();
    try {
        const { user, expired: ended } = await authApi.session();
        if (!user) {
            if (ended) expired();
            else if (account()) endLocally();
        } else if (sync && account()?.id === user.id) {
            showAccount(user);
            await flush();
        } else {
            await signedIn(user, false, returning);
        }
    } catch {
        if (sync) {
            sync.setStatus("pending");
            scheduleRetry();
        }
    } finally {
        setChecked(true);
    }
}

export async function signOut(): Promise<void> {
    await authApi.signOut().catch(ignore);
    endLocally();
    setNotice(null);
}

/** Deletes the account and everything stored with it, then signs out. */
export async function deleteAccount(): Promise<void> {
    await api.me.remove();
    dropOutbox();
    endLocally();
    setNotice(null);
}

if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
        flush().catch(ignore);
    });
    window.addEventListener("focus", () => {
        if (sync) checkSession().catch(ignore);
    });
}
