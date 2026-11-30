// The learner's progress, as the signed-in account holds it. It lives in memory for the session: the
// account sync loads it after sign-in, sends every open and finish to the API, and keeps a write
// that can't get there in the account's outbox. Nothing here is read back from browser storage.
import { createSignal } from "solid-js";
import { noSync } from "../lib/sync";
import type { Sync } from "../lib/sync";
import { emptyProgress, fromRecords, mergeProgress, withFinish, withOpen } from "./progress-model";
import type { Progress } from "./progress-model";

const [progress, setProgress] = createSignal<Progress>(emptyProgress());
const [sync, setSync] = createSignal<Sync>(noSync);
const [loaded, setLoaded] = createSignal(false);

/** Everything opened and finished, including ids the catalogue no longer has. */
export { progress };

/** True once the account's record has arrived, so screens don't guess from an empty one. */
export const progressLoaded = loaded;

/** The sync in use: the account's once signed in, a no-op before then. */
export const currentSync = sync;

const nowIso = () => new Date().toISOString();

const ignore = () => undefined;

/** Records that an exercise was opened. Opening a finished one changes nothing. */
export function recordOpen(id: string): void {
    const at = nowIso();
    if (progress().done[id]) return;
    setProgress((p) => withOpen(p, id, at));
    sync().open(id, at).catch(ignore);
}

/**
 * Records a finish and returns the postmark date, which is the first finish's even when the
 * exercise was done before.
 */
export function recordFinish(id: string): string {
    const at = nowIso();
    const next = setProgress((p) => withFinish(p, id, at));
    sync().finish(id, at).catch(ignore);
    return next.done[id]?.finishedAt ?? at;
}

/** Puts a whole record in place, such as the account's after sign-in. */
export function replaceProgress(next: Progress): void {
    setProgress(next);
    setLoaded(true);
}

/** Switches where progress goes. Going back to no sync, on sign-out, empties what's shown. */
export function useSync(next: Sync): void {
    setSync(next);
    setLoaded(false);
    if (next === noSync) setProgress(emptyProgress());
}

/** Pulls the account's record and folds it in. */
export async function refreshFromSync(): Promise<void> {
    const s = sync();
    const records = await s.pull();
    if (!records || s !== sync()) return;
    setProgress((p) => mergeProgress(p, fromRecords(records)));
}

if (typeof window !== "undefined") {
    window.addEventListener("focus", () => {
        if (sync() !== noSync) refreshFromSync().catch(ignore);
    });
}
