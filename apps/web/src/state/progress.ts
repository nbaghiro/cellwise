// The learner's progress for this session. Signed out it lives in browser storage, and every write
// reads the stored value first and merges into it, so two tabs keep each other's work; another
// tab's write arrives through the storage event. Signed in, the account sync holds it instead.
import { createSignal } from "solid-js";
import { localSync } from "../lib/sync";
import type { Sync } from "../lib/sync";
import { markUnsaved } from "./notice";
import {
    emptyProgress,
    fromRecords,
    mergeProgress,
    parseProgress,
    withFinish,
    withOpen,
} from "./progress-model";
import type { Progress } from "./progress-model";
import { browserStorage, persisted, STORAGE, writeRecord } from "./storage";

const store = persisted(STORAGE.progress, emptyProgress, parseProgress);

const initial = store.load();
if (!initial.writable) markUnsaved();

const [progress, setProgress] = createSignal<Progress>(initial.value);
const [sync, setSync] = createSignal<Sync>(localSync);

/** Everything opened and finished, including ids the catalogue no longer has. */
export { progress };

/** The sync in use: local signed out, the account's once signed in. */
export const currentSync = sync;

const nowIso = () => new Date().toISOString();

function commit(change: (p: Progress) => Progress): Progress {
    if (sync().mode === "account") {
        const next = change(progress());
        setProgress(next);
        return next;
    }
    const memory = progress();
    const r = store.update((stored) => change(mergeProgress(stored, memory)), memory);
    if (!r.saved) markUnsaved();
    setProgress(r.value);
    return r.value;
}

const ignore = () => undefined;

/** Records that an exercise was opened. Opening a finished one changes nothing. */
export function recordOpen(id: string): void {
    const at = nowIso();
    if (progress().done[id]) return;
    commit((p) => withOpen(p, id, at));
    sync().open(id, at).catch(ignore);
}

/**
 * Records a finish and returns the postmark date, which is the first finish's even when the
 * exercise was done before.
 */
export function recordFinish(id: string): string {
    const at = nowIso();
    const next = commit((p) => withFinish(p, id, at));
    sync().finish(id, at).catch(ignore);
    return next.done[id]?.finishedAt ?? at;
}

/** Puts a whole record in place, such as the account's after sign-in. */
export function replaceProgress(next: Progress): void {
    if (sync().mode === "local" && !writeRecord(browserStorage(), STORAGE.progress, next))
        markUnsaved();
    setProgress(next);
}

/** Folds a record in, keeping the earlier finish and the later open of each exercise. */
export function mergeIntoProgress(other: Progress): void {
    commit((p) => mergeProgress(p, other));
}

/** Empties browser storage, after its progress has reached an account. */
export function clearLocalProgress(): void {
    writeRecord(browserStorage(), STORAGE.progress, emptyProgress());
}

/**
 * Switches where progress goes. The account sync installs itself after sign-in, having merged the
 * browser's progress; going back to the local sync reloads what this browser holds.
 */
export function useSync(next: Sync): void {
    setSync(next);
    if (next.mode === "local") setProgress(store.load().value);
}

/** Pulls the account's record and folds it in. Does nothing signed out. */
export async function refreshFromSync(): Promise<void> {
    const s = sync();
    const records = await s.pull();
    if (!records || s !== sync()) return;
    mergeIntoProgress(fromRecords(records));
}

if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
        if (sync().mode !== "local") return;
        if (e.key !== null && e.key !== STORAGE.progress) return;
        const loaded = store.load();
        if (loaded.writable) setProgress(loaded.value);
    });
    window.addEventListener("focus", () => {
        if (sync().mode === "account") refreshFromSync().catch(ignore);
    });
}
