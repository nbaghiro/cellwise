// What browser storage holds for an account. Signed-out progress (cellwise.progress.v1) goes to the
// next account that signs in, then empties. A signed-in account's writes that couldn't reach the
// API (offline, the API down, an expired session) wait in the outbox (cellwise.outbox.v1) under
// that account's id: only that account sends them, and another account signing in drops them.
import { emptyProgress, mergeProgress, parseProgress } from "../state/progress-model";
import type { Progress } from "../state/progress-model";
import { persisted, STORAGE } from "../state/storage";

interface Outbox extends Progress {
    readonly account: string | null;
}

const emptyOutbox = (): Outbox => ({ account: null, ...emptyProgress() });

function parseOutbox(raw: Record<string, unknown>): Outbox | null {
    const progress = parseProgress(raw);
    const account = raw["account"];
    if (!progress || (account !== null && typeof account !== "string")) return null;
    return { account, ...progress };
}

const browser = persisted(STORAGE.progress, emptyProgress, parseProgress);
const outbox = persisted(STORAGE.outbox, emptyOutbox, parseOutbox);

export const isEmpty = (p: Progress): boolean =>
    Object.keys(p.started).length === 0 && Object.keys(p.done).length === 0;

const progressOf = (o: Outbox): Progress => ({ started: o.started, done: o.done });

/** This browser's signed-out progress. */
export function readBrowserProgress(): Progress {
    return browser.load().value;
}

/** What waits to reach this account, or nothing when the outbox belongs to another. */
export function readOutbox(account: string): Progress {
    const stored = outbox.load().value;
    return stored.account === account ? progressOf(stored) : emptyProgress();
}

/** Everything this browser has for the account: signed-out progress and its own outbox. */
export function pendingFor(account: string): Progress {
    return mergeProgress(readBrowserProgress(), readOutbox(account));
}

/** Keeps an account's change in this browser until it reaches the account. */
export function keepLocally(account: string, change: Progress): void {
    outbox.update((stored) => {
        const mine = stored.account === account ? progressOf(stored) : emptyProgress();
        return { account, ...mergeProgress(mine, change) };
    }, emptyOutbox());
}

/** Drops another account's outbox, so it never reaches this one. */
export function dropOtherOutbox(account: string): void {
    const stored = outbox.load().value;
    if (stored.account !== null && stored.account !== account)
        outbox.update(emptyOutbox, emptyOutbox());
}

/** Empties the outbox, such as when its account is deleted. */
export function dropOutbox(): void {
    outbox.update(emptyOutbox, emptyOutbox());
}

function without(stored: Progress, sent: Progress): Progress {
    const started = Object.fromEntries(
        Object.entries(stored.started).filter(([id, at]) => sent.started[id] !== at),
    );
    const done = Object.fromEntries(
        Object.entries(stored.done).filter(([id, c]) => sent.done[id]?.finishedAt !== c.finishedAt),
    );
    return { started, done };
}

/**
 * Takes out what a merge delivered to the account, from signed-out progress and from the account's
 * outbox. Anything written while it was on its way stays for the next.
 */
export function clearDelivered(account: string, sent: Progress): void {
    browser.update((stored) => without(stored, sent), emptyProgress());
    outbox.update(
        (stored) =>
            stored.account === account ? { account, ...without(progressOf(stored), sent) } : stored,
        emptyOutbox(),
    );
}
