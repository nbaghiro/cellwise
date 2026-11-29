// A signed-in account's writes that couldn't reach the API (offline, the API down, an expired
// session) wait in the outbox (cellwise.outbox.v1) under that account's id. Only that account sends
// them when it signs in again; another account signing in drops them. Signing out empties it.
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

const outbox = persisted(STORAGE.outbox, emptyOutbox, parseOutbox);

export const isEmpty = (p: Progress): boolean =>
    Object.keys(p.started).length === 0 && Object.keys(p.done).length === 0;

const progressOf = (o: Outbox): Progress => ({ started: o.started, done: o.done });

/** What waits to reach this account, or nothing when the outbox belongs to another. */
export function readOutbox(account: string): Progress {
    const stored = outbox.load().value;
    return stored.account === account ? progressOf(stored) : emptyProgress();
}

/** Keeps an account's change in this browser until it reaches the account. */
export function keepLocally(account: string, change: Progress): void {
    outbox.update((stored) => {
        const mine = stored.account === account ? progressOf(stored) : emptyProgress();
        return { account, ...mergeProgress(mine, change) };
    }, emptyOutbox());
}

/** The account the outbox was last kept for, or null when nobody has claimed it. */
export const outboxOwner = (): string | null => outbox.load().value.account;

/**
 * Makes the outbox this account's. Another account's waiting writes are dropped, so they never
 * reach this one.
 */
export function claimOutbox(account: string): void {
    outbox.update(
        (stored) => (stored.account === account ? stored : { ...emptyOutbox(), account }),
        emptyOutbox(),
    );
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
 * Takes out what reached the account. Anything written while it was on its way stays for the next
 * delivery.
 */
export function clearDelivered(account: string, sent: Progress): void {
    outbox.update(
        (stored) =>
            stored.account === account ? { account, ...without(progressOf(stored), sent) } : stored,
        emptyOutbox(),
    );
}

/** What became of one queued write. */
export type Sent = "sent" | "later" | "expired";

/**
 * What a failed write's status means for the outbox. No answer, a 5xx or 429 waits for a retry,
 * and a 401 means the session ended. Any other refusal is for good, so the write counts as sent
 * and doesn't wait forever.
 */
export function sendOutcome(status: number | null): Sent {
    if (status === null || status === 0 || status >= 500 || status === 429) return "later";
    if (status === 401) return "expired";
    return "sent";
}
