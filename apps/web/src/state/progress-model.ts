// Signed-out progress as stored under cellwise.progress.v1, and the pure operations on it. Ids the
// catalogue doesn't know are kept, since they may be retired exercises.
import type { ExerciseProgress } from "@cellwise/contract";
import { isRecord } from "./storage";

export interface Completion {
    /** ISO time of the first finish: the postmark date. */
    readonly finishedAt: string;
}

export interface Progress {
    /** Exercise id to the ISO time it was last opened, for exercises not yet finished. */
    readonly started: Readonly<Record<string, string>>;
    /** Exercise id to its first completion. */
    readonly done: Readonly<Record<string, Completion>>;
}

export const emptyProgress = (): Progress => ({ started: {}, done: {} });

const isTime = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v));

/** Reads a stored record, dropping entries with the wrong shape rather than the whole value. */
export function parseProgress(raw: Record<string, unknown>): Progress | null {
    const { started, done } = raw;
    if (!isRecord(started) || !isRecord(done)) return null;
    const s: Record<string, string> = {};
    for (const [id, at] of Object.entries(started)) if (isTime(at)) s[id] = at;
    const d: Record<string, Completion> = {};
    for (const [id, c] of Object.entries(done))
        if (isRecord(c) && isTime(c["finishedAt"])) d[id] = { finishedAt: c["finishedAt"] };
    return { started: s, done: d };
}

const earlier = (a: string, b: string) => (Date.parse(a) <= Date.parse(b) ? a : b);
const later = (a: string, b: string) => (Date.parse(a) >= Date.parse(b) ? a : b);

/** Union of two records: the earlier finish and the later open win, and done leaves started. */
export function mergeProgress(a: Progress, b: Progress): Progress {
    const done: Record<string, Completion> = { ...a.done };
    for (const [id, c] of Object.entries(b.done)) {
        const mine = done[id];
        done[id] = mine ? { finishedAt: earlier(mine.finishedAt, c.finishedAt) } : c;
    }
    const started: Record<string, string> = {};
    for (const src of [a.started, b.started])
        for (const [id, at] of Object.entries(src)) {
            if (done[id]) continue;
            const mine = started[id];
            started[id] = mine ? later(mine, at) : at;
        }
    return { started, done };
}

/** Records an open. A finished exercise stays finished and isn't listed as started again. */
export function withOpen(p: Progress, id: string, at: string): Progress {
    if (p.done[id]) return p;
    return { started: { ...p.started, [id]: at }, done: p.done };
}

/** Records a finish. The first finish's date is kept. */
export function withFinish(p: Progress, id: string, at: string): Progress {
    const started = Object.fromEntries(Object.entries(p.started).filter(([key]) => key !== id));
    const done = p.done[id] ? p.done : { ...p.done, [id]: { finishedAt: at } };
    return { started, done };
}

/** One list of opens and finishes, for the API's merge and progress bodies. */
export function toRecords(p: Progress): ExerciseProgress[] {
    const out: ExerciseProgress[] = [];
    for (const [exerciseId, openedAt] of Object.entries(p.started))
        out.push({ exerciseId, openedAt, finishedAt: null });
    for (const [exerciseId, c] of Object.entries(p.done))
        out.push({ exerciseId, openedAt: c.finishedAt, finishedAt: c.finishedAt });
    return out;
}

/** The API's list back into the browser's shape. */
export function fromRecords(records: readonly ExerciseProgress[]): Progress {
    const started: Record<string, string> = {};
    const done: Record<string, Completion> = {};
    for (const r of records) {
        if (r.finishedAt) done[r.exerciseId] = { finishedAt: r.finishedAt };
        else started[r.exerciseId] = r.openedAt;
    }
    return { started, done };
}
