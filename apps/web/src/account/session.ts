// The signed-in session in the app. On load and on every move to another screen it asks the API
// who is signed in. Signing in shows the account's progress and settings and sends anything waiting
// in its outbox; a session that ends clears them, and the gate sends the learner to sign in.
import type { User } from "@cellwise/contract";
import { createSignal } from "solid-js";
import { api, isApiError } from "../lib/api";
import { fromAccountKeyboard, noSync, toAccountKeyboard } from "../lib/sync";
import type { SyncStatus } from "../lib/sync";
import {
    account,
    applyAccountSettings,
    clearAccountSettings,
    currentSync,
    detectedKeyboard,
    fromRecords,
    replaceProgress,
    setAccount,
    useSync,
} from "../state";
import type { Progress } from "../state";
import { createAccountSync } from "./account-sync";
import type { AccountSync } from "./account-sync";
import { authApi } from "./auth-api";
import { clearDelivered, dropOtherOutbox, dropOutbox, isEmpty, readOutbox } from "./outbox";

const [checked, setChecked] = createSignal(false);
const [ended, setEnded] = createSignal(false);
const [unreachable, setUnreachable] = createSignal(false);

/** True once the first look at the session has answered, either way. */
export const sessionKnown = checked;

/**
 * True when the session ended on the server while the app was open, so the sign-in page can say
 * why it's there. Cleared by the next sign-in.
 */
export const sessionEnded = ended;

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

function expired(): void {
    if (!account()) return;
    end();
    setEnded(true);
}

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

type Sent = "sent" | "later" | "expired";

/**
 * Sends one queued write with its own time. A write the API refuses for good, such as a Pro finish
 * after the plan ended, counts as sent, so it doesn't wait forever.
 */
async function sendOne(write: () => Promise<unknown>): Promise<Sent> {
    try {
        await write();
        return "sent";
    } catch (err) {
        if (!isApiError(err) || err.status === 0 || err.status >= 500) return "later";
        if (err.status === 401) return "expired";
        if (err.status === 429) return "later";
        return "sent";
    }
}

/** Sends the account's outbox, then shows the account's record. */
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
            outcome = await sendOne(() => api.progress.finish(id, c.finishedAt));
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
        return;
    }
    retryDelay = 2000;
    const records = await s.pull();
    if (records && s === sync) {
        replaceProgress(fromRecords(records));
        s.setStatus("saved");
    }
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
        const records = await s.pull();
        if (records && s === sync) {
            replaceProgress(fromRecords(records));
            s.setStatus("saved");
        }
    }
    if (s === sync) await s.retrySettings();
}

/**
 * Switches the app to a signed-in account. A new account takes this device's keyboard, as one made
 * on it would.
 */
export async function signedIn(user: User, created: boolean): Promise<void> {
    setEnded(false);
    dropOtherOutbox(user.id);
    const s = install(user);
    const os = detectedKeyboard();
    if (created && toAccountKeyboard(os) !== user.keyboard)
        s.saveSettings({ keyboard: os }).catch(ignore);
    const waiting = readOutbox(user.id);
    if (!isEmpty(waiting)) {
        replaceProgress(waiting);
        await deliver(user.id, waiting);
        return;
    }
    const records = await s.pull();
    if (records && s === sync) replaceProgress(fromRecords(records));
}

/** Asks the API who is signed in. Called on load and on each move to another screen. */
export async function checkSession(): Promise<void> {
    try {
        const { user, expired: gone } = await authApi.session();
        setUnreachable(false);
        if (!user) {
            if (account()) {
                if (gone) expired();
                else end();
            }
        } else if (sync && account()?.id === user.id) {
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

/** Ends the session on the server and in this tab. The caller then leaves for the site. */
export async function signOut(): Promise<void> {
    await authApi.signOut().catch(ignore);
    end();
}

/** Deletes the account and everything stored with it, then signs out. */
export async function deleteAccount(): Promise<void> {
    await api.me.remove();
    dropOutbox();
    end();
}

if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
        flush().catch(ignore);
    });
    window.addEventListener("focus", () => {
        if (sync) checkSession().catch(ignore);
    });
}
