// Browser storage as the account's outbox. Signed out it holds the learner's progress; signed in it
// holds only what couldn't reach the account yet (offline, the API down, an expired session), and
// the next merge sends it and empties it.
import { emptyProgress, mergeProgress, parseProgress } from "../state/progress-model";
import type { Progress } from "../state/progress-model";
import { persisted, STORAGE } from "../state/storage";

const store = persisted(STORAGE.progress, emptyProgress, parseProgress);

export function readOutbox(): Progress {
    return store.load().value;
}

export const isEmpty = (p: Progress): boolean =>
    Object.keys(p.started).length === 0 && Object.keys(p.done).length === 0;

/** Keeps a change in this browser until it reaches the account. */
export function keepLocally(change: Progress): void {
    store.update((stored) => mergeProgress(stored, change), emptyProgress());
}

/** Takes out what a merge delivered. Anything written while it was on its way stays for the next. */
export function clearDelivered(sent: Progress): void {
    store.update((stored) => {
        const started = Object.fromEntries(
            Object.entries(stored.started).filter(([id, at]) => sent.started[id] !== at),
        );
        const done = Object.fromEntries(
            Object.entries(stored.done).filter(
                ([id, c]) => sent.done[id]?.finishedAt !== c.finishedAt,
            ),
        );
        return { started, done };
    }, emptyProgress());
}
