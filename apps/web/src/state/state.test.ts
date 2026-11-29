import { catalog, outlineOf } from "@cellwise/content";
import { describe, expect, it } from "vitest";
import { buildView, finishResult, nextInUnit } from "./catalog-view";
import {
    emptyProgress,
    fromRecords,
    mergeProgress,
    parseProgress,
    withFinish,
    withOpen,
} from "./progress-model";
import type { Progress } from "./progress-model";
import { persisted } from "./storage";
import type { KeyValue } from "./storage";

const KEY = "cellwise.test.v1";
const T1 = "2026-11-03T10:00:00.000Z";
const T2 = "2026-11-20T10:00:00.000Z";

class Memory implements KeyValue {
    readonly map = new Map<string, string>();
    full = false;
    getItem(key: string) {
        return this.map.get(key) ?? null;
    }
    setItem(key: string, value: string) {
        if (this.full) throw new DOMException("full", "QuotaExceededError");
        this.map.set(key, value);
    }
    removeItem(key: string) {
        this.map.delete(key);
    }
}

describe("progress records", () => {
    it("keeps the first finish and leaves started once done", () => {
        let p = withOpen(emptyProgress(), "a/b", T1);
        p = withFinish(p, "a/b", T1);
        p = withFinish(p, "a/b", T2);
        expect(p).toEqual({ started: {}, done: { "a/b": { finishedAt: T1 } } });
        expect(withOpen(p, "a/b", T2)).toBe(p);
    });

    it("merges with the earlier finish and the later open", () => {
        const a: Progress = { started: { "x/y": T1 }, done: { "a/b": { finishedAt: T2 } } };
        const b: Progress = {
            started: { "x/y": T2, "a/b": T2 },
            done: { "a/b": { finishedAt: T1 } },
        };
        expect(mergeProgress(a, b)).toEqual({
            started: { "x/y": T2 },
            done: { "a/b": { finishedAt: T1 } },
        });
    });

    it("drops bad entries rather than the whole record", () => {
        expect(
            parseProgress({ started: { "a/b": "nope", "c/d": T1 }, done: { "e/f": { at: 1 } } }),
        ).toEqual({ started: { "c/d": T1 }, done: {} });
        expect(parseProgress({ started: [], done: {} })).toBeNull();
    });

    it("reads the API's list into opens and finishes", () => {
        const p: Progress = { started: { "x/y": T2 }, done: { "a/b": { finishedAt: T1 } } };
        expect(
            fromRecords([
                { exerciseId: "x/y", openedAt: T2, finishedAt: null },
                { exerciseId: "a/b", openedAt: T2, finishedAt: T1 },
            ]),
        ).toEqual(p);
    });
});

describe("persisted records", () => {
    const make = (mem: Memory) => persisted(KEY, emptyProgress, parseProgress, () => mem);

    it("treats malformed values as empty and replaces them on save", () => {
        const mem = new Memory();
        mem.map.set(KEY, "{not json");
        const store = make(mem);
        expect(store.load()).toEqual({ value: emptyProgress(), writable: true });
        const r = store.update((p) => withOpen(p, "a/b", T1), emptyProgress());
        expect(r.saved).toBe(true);
        expect(JSON.parse(mem.map.get(KEY) ?? "")).toEqual({
            version: 1,
            started: { "a/b": T1 },
            done: {},
        });
    });

    it("leaves a newer version untouched", () => {
        const mem = new Memory();
        const newer = JSON.stringify({ version: 2, things: {} });
        mem.map.set(KEY, newer);
        const store = make(mem);
        expect(store.load().writable).toBe(false);
        const r = store.update((p) => withFinish(p, "a/b", T1), emptyProgress());
        expect(r).toMatchObject({ saved: false, value: { done: { "a/b": { finishedAt: T1 } } } });
        expect(mem.map.get(KEY)).toBe(newer);
    });

    it("merges into what another tab stored", () => {
        const mem = new Memory();
        const store = make(mem);
        store.update((p) => withOpen(p, "a/b", T1), emptyProgress());
        mem.map.set(
            KEY,
            JSON.stringify({ version: 1, started: {}, done: { "c/d": { finishedAt: T1 } } }),
        );
        store.update((p) => withFinish(p, "a/b", T2), emptyProgress());
        expect(Object.keys(store.load().value.done).sort()).toEqual(["a/b", "c/d"]);
    });

    it("reports a full store as not saved", () => {
        const mem = new Memory();
        mem.full = true;
        const r = make(mem).update((p) => withOpen(p, "a/b", T1), emptyProgress());
        expect(r.saved).toBe(false);
        expect(r.value.started["a/b"]).toBe(T1);
    });

    it("runs on memory when storage is blocked", () => {
        const store = persisted(KEY, emptyProgress, parseProgress, () => null);
        expect(store.load().writable).toBe(false);
        const memory = withOpen(emptyProgress(), "x/y", T1);
        const r = store.update((p) => withFinish(p, "a/b", T2), memory);
        expect(r.saved).toBe(false);
        expect(Object.keys(r.value.started)).toEqual(["x/y"]);
    });
});

describe("the catalogue view", () => {
    const cat = outlineOf(catalog());
    const formulas = cat.units.find((u) => u.slug === "formulas");
    const ids = (formulas?.exercises ?? []).map((e) => `formulas/${e.slug}`);
    const all = cat.units.flatMap((u) => u.exercises.map((e) => `${u.slug}/${e.slug}`));
    const doneAll = (list: readonly string[], at = T1): Progress => ({
        started: {},
        done: Object.fromEntries(list.map((id) => [id, { finishedAt: at }])),
    });

    it("counts every badge kind and starts at none", () => {
        const v = buildView(cat, emptyProgress());
        expect(v.units).toHaveLength(15);
        expect(v.badges.exercise).toEqual({ earned: 0, total: all.length });
        expect(v.badges.unit.total).toBe(15);
        expect(v.badges.course.total).toBe(cat.courses.length);
        expect(v.firstPick?.id).toBe(all[0]);
        expect(v.continueList).toEqual([]);
    });

    it("earns the unit badge once every exercise in it is done", () => {
        const v = buildView(cat, doneAll(ids));
        const unit = v.unit("formulas");
        expect(unit?.earned).toBe(true);
        expect(unit?.state).toBe("complete");
        expect(unit?.earnedAt).toBe(T1);
        expect(v.badges.earned).toBe(ids.length + 1);
        // A unit with no exercises yet has nothing to earn.
        expect(v.units.filter((u) => u.total === 0).every((u) => !u.earned)).toBe(true);
    });

    it("lists started exercises newest first and leaves unknown ids out of counts", () => {
        const p: Progress = {
            started: { [ids[0] ?? ""]: T1, [ids[1] ?? ""]: T2 },
            done: { "formulas/no-longer-here": { finishedAt: T1 } },
        };
        const v = buildView(cat, p);
        expect(v.continueList.map((e) => e.id)).toEqual([ids[1], ids[0]]);
        expect(v.badges.earned).toBe(0);
        expect(v.retired).toEqual([{ id: "formulas/no-longer-here", finishedAt: T1 }]);
        expect(v.unit("formulas")?.state).toBe("new");
    });

    it("says what a finish earned, and nothing new the second time", () => {
        const last = ids[ids.length - 1] ?? "";
        const beforeP = doneAll(ids.slice(0, -1));
        const before = buildView(cat, beforeP);
        const after = buildView(cat, withFinish(beforeP, last, T2));
        const r = finishResult(before, after, last, T2);
        expect(r.fresh).toBe(true);
        expect(r.unitEarned?.slug).toBe("formulas");
        expect(r.next).toBeNull();
        const again = finishResult(after, after, last, T1);
        expect(again.fresh).toBe(false);
        expect(again.unitEarned).toBeNull();
    });

    it("suggests the next exercise not done in the unit, wrapping round", () => {
        const v = buildView(cat, doneAll([ids[0] ?? "", ids[2] ?? ""]));
        expect(nextInUnit(v, ids[0] ?? "")?.id).toBe(ids[1]);
        expect(nextInUnit(v, ids[ids.length - 1] ?? "")?.id).toBe(ids[1]);
    });
});
