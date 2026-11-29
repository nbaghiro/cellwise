// The signed-in session in the app. On load and on every move to another screen it asks the API
// who is signed in. Signing in shows the account's progress and settings and sends anything waiting
// in its outbox. A session that ends while the app is open is a lapse: the account is cleared, but
// the gate keeps the page as it is under a sign-in prompt, so nothing on it is lost.
import type { User } from "@cellwise/contract";
import { createSignal } from "solid-js";
import { api, isApiError } from "../lib/api";
import { fromAccountKeyboard, noSync, toAccountKeyboard } from "../lib/sync";
import type { SyncStatus } from "../lib/sync";
import { clearLocalHistory } from "../player/local-store";
import {
    account,
    applyAccountSettings,
    clearAccountSettings,
    currentSync,
    detectedKeyboard,
    fromRecords,
    mergeProgress,
    replaceProgress,
    setAccount,
    useSync,
} from "../state";
import type { Progress } from "../state";
import { createAccountSync } from "./account-sync";
import type { AccountSync } from "./account-sync";
import { authApi } from "./auth-api";
import {
    claimOutbox,
    clearDelivered,
    dropOutbox,
    isEmpty,
    outboxOwner,
    readOutbox,
    sendOutcome,
} from "./outbox";
import type { Sent } from "./outbox";

/** A session that ended while the app was open: expired on the server, or signed out elsewhere. */
export interface Lapse {
    readonly reason: "expired" | "signed-out";
    /** The account that was signed in, so signing in as another one starts the page afresh. */
    readonly account: string;
    readonly email: string;
}

const [checked, setChecked] = createSignal(false);
const [lapsed, setLapsed] = createSignal<Lapse | null>(null);
const [unreachable, setUnreachable] = createSignal(false);

/** True once the first look at the session has answered, either way. */
export const sessionKnown = checked;

/** The session that ended while the app was open, until the next sign-in. */
export const sessionLapsed = lapsed;

/** True when the last session check couldn't reach the API and nobody is signed in here. */
export const sessionUnreachable = unreachable;

/** What the sync status says: off until an account is installed. */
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

/** Forgets the account in this tab. Its outbox stays for its next sign-in. */
function end(): void {
    sync = null;
    clearTimeout(retryTimer);
    retryTimer = undefined;
    useSync(noSync);
    setAccount(null);
    clearAccountSettings();
}

/** The session ended under an open page. The lapse is set first, so the gate keeps the page. */
function lapse(reason: Lapse["reason"]): void {
    const user = account();
    if (!user) return;
    setLapsed({ reason, account: user.id, email: user.email });
    end();
}

const expired = () => {
    lapse("expired");
};

function install(user: User): AccountSync {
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

/** Sends one queued write with its own time. */
async function sendOne(write: () => Promise<unknown>): Promise<Sent> {
    try {
        await write();
        return "sent";
    } catch (err) {
        return sendOutcome(isApiError(err) ? err.status : null);
    }
}

/**
 * Sends a queued finish. A finish the plan no longer opens (403) is dropped, but its open is sent
 * in its place, so the exercise still shows as started.
 */
async function sendFinish(id: string, at: string): Promise<Sent> {
    try {
        await api.progress.finish(id, at);
        return "sent";
    } catch (err) {
        if (isApiError(err) && err.status === 403) return sendOne(() => api.progress.start(id, at));
        return sendOutcome(isApiError(err) ? err.status : null);
    }
}

/**
 * Shows the account's record with anything still waiting in its outbox on top. True when the
 * record arrived.
 */
async function showRecord(s: AccountSync, user: string): Promise<boolean> {
    const records = await s.pull();
    if (!records || s !== sync) return false;
    replaceProgress(mergeProgress(fromRecords(records), readOutbox(user)));
    return true;
}

/**
 * Sends the account's outbox, then shows the account's record. When sending stops early the record
 * is still shown, with what's left waiting on top, so the account's badges never disappear.
 */
async function deliver(user: string, waiting: Progress): Promise<void> {
    const s = sync;
    if (!s) return;
    s.setStatus("saving");
    const sent: { started: Record<string, string>; done: Record<string, { finishedAt: string }> } =
        { started: {}, done: {} };
    let outcome: Sent = "sent";
    for (const [id, at] of Object.entries(waiting.started)) {
        outcome = await sendOne(() => api.progress.start(id, at));
        if (outcome !== "sent") break;
        sent.started[id] = at;
    }
    if (outcome === "sent")
        for (const [id, c] of Object.entries(waiting.done)) {
            outcome = await sendFinish(id, c.finishedAt);
            if (outcome !== "sent") break;
            sent.done[id] = c;
        }
    clearDelivered(user, sent);
    if (s !== sync) return;
    if (outcome === "expired") {
        expired();
        return;
    }
    if (outcome === "later") {
        s.setStatus("pending");
        scheduleRetry();
        await showRecord(s, user);
        return;
    }
    retryDelay = 2000;
    if (await showRecord(s, user)) s.setStatus("saved");
}

/** Sends anything waiting in this browser, and settings that failed to save. */
export async function flush(): Promise<void> {
    const s = sync;
    const user = account();
    if (!s || !user) return;
    const waiting = readOutbox(user.id);
    if (!isEmpty(waiting)) {
        await deliver(user.id, waiting);
    } else if (s.status() === "pending") {
        if (await showRecord(s, user.id)) s.setStatus("saved");
    }
    if (s === sync) await s.retrySettings();
}

/**
 * Switches the app to a signed-in account. A new account takes this device's keyboard, as one made
 * on it would.
 */
export async function signedIn(user: User, created: boolean): Promise<void> {
    const owner = outboxOwner();
    if (owner !== null && owner !== user.id) clearLocalHistory();
    claimOutbox(user.id);
    const s = install(user);
    setLapsed(null);
    const os = detectedKeyboard();
    if (created && toAccountKeyboard(os) !== user.keyboard)
        s.saveSettings({ keyboard: os }).catch(ignore);
    const waiting = readOutbox(user.id);
    if (!isEmpty(waiting)) {
        replaceProgress(waiting);
        await deliver(user.id, waiting);
        return;
    }
    await showRecord(s, user.id);
}

/** Asks the API who is signed in. Called on load and on each move to another screen. */
export async function checkSession(): Promise<void> {
    try {
        const { user, expired: gone } = await authApi.session();
        setUnreachable(false);
        if (!user) lapse(gone ? "expired" : "signed-out");
        else if (sync && account()?.id === user.id) {
            showAccount(user);
            await flush();
        } else {
            await signedIn(user, false);
        }
    } catch {
        if (sync) {
            sync.setStatus("pending");
            scheduleRetry();
        } else setUnreachable(true);
    } finally {
        setChecked(true);
    }
}

/**
 * Ends the session on the server and in this tab. Anything still waiting is sent first; what can't
 * be sent is dropped with the task-run bests and drill history, so nothing of this account stays
 * in a shared browser. The caller then leaves for the site.
 */
export async function signOut(): Promise<void> {
    await flush().catch(ignore);
    await authApi.signOut().catch(ignore);
    end();
    dropOutbox();
    clearLocalHistory();
}

/** Deletes the account and everything stored with it, then signs out. */
export async function deleteAccount(): Promise<void> {
    await api.me.remove();
    end();
    dropOutbox();
    clearLocalHistory();
}

if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
        flush().catch(ignore);
    });
    window.addEventListener("focus", () => {
        if (sync) checkSession().catch(ignore);
    });
}
