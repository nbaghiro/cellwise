import { describe, expect, it } from "vitest";
import { SHORTCUTS, shortcutChord, shortcutLabel } from "../../core/keys";
import type { ShortcutId } from "../../core/keys";
import { FormatRegistry } from "../../core/registry";
import { replayStep, SheetDriver } from "../../core/replay";
import { StepSession } from "../../core/session";
import { createSheet } from "../../core/sheet";
import { messageText } from "../../core/text";
import caseFormat, { caseMinutes, clockText } from "../case";
import drill, {
    chordLabel,
    drillOrder,
    drillQueue,
    isReserved,
    matchesShortcut,
    nextHistory,
    pressedChord,
    isReservedItem,
    otherKeyboardOnly,
    sequenceStep,
} from "../drill";
import examTask, { applyRibbon, ORDERS_SHEET } from "../exam-task";
import run, { goalMet, REVENUE_SHEET, runResult, SAMPLE_TASKS, splitTargets } from "../run";

const registry = FormatRegistry.fromModules({
    "./drill.ts": { default: drill },
    "./run.ts": { default: run },
    "./case.ts": { default: caseFormat },
    "./exam-task.ts": { default: examTask },
});
const formats = (id: string) => registry.get(id);
const flush = () => Promise.resolve();
const ids = (list: readonly { id: string }[]) => list.map((x) => x.id);

describe("the drill queue", () => {
    const sample = { format: "drill", title: "x" };

    it("puts the most missed first, then the least seen", () => {
        const at = "2026-11-20T10:00:00Z";
        const history = {
            jump: { seen: 6, missed: 3, lastAt: at },
            cur: { seen: 2, missed: 1, lastAt: at },
            edit: { seen: 5, missed: 1, lastAt: at },
            fill: { seen: 1, missed: 0, lastAt: at },
            sum: { seen: 8, missed: 0, lastAt: at },
        };
        expect(ids(drillOrder(sample, history))).toEqual(["jump", "cur", "edit", "fill", "sum"]);
        expect(ids(drillQueue(sample, "win", history)).slice(0, 5)).toEqual([
            "jump",
            "cur",
            "edit",
            "fill",
            "sum",
        ]);
    });

    it("repeats weak shortcuts in later rounds and stops at max", () => {
        const queue = ids(drillQueue(sample, "win"));
        expect(queue.slice(0, 5)).toEqual(["cur", "sum", "edit", "fill", "jump"]);
        expect(queue.filter((x) => x === "cur")).toHaveLength(3);
        expect(queue.filter((x) => x === "fill")).toHaveLength(1);
        const three = { ...sample, items: ["fill", "sum", "cur"], max: 3 };
        expect(ids(drillQueue(three, "win"))).toEqual(["cur", "sum", "fill"]);
    });

    it("drills filters now that the grid turns them on and off", () => {
        const step = { ...sample, items: ["filter", "fill"] };
        expect(ids(drillQueue(step, "win"))).toEqual(["filter", "fill", "filter", "filter"]);
        expect(drill.validate?.(step)).toEqual([]);
        expect(drill.validate?.(sample)).toEqual([]);
    });

    it("drills KeyTips on Windows and shows them for reference on a Mac", () => {
        const step = { ...sample, items: ["kt-wrap", "kt-borders"] };
        expect(ids(drillQueue(step, "win"))).toEqual([
            "kt-wrap",
            "kt-borders",
            "kt-wrap",
            "kt-borders",
        ]);
        expect(drillQueue(step, "mac")).toEqual([]);
        expect(otherKeyboardOnly(step, "mac")).toBe(true);
        expect(drill.validate?.(step)).toEqual([]);
        expect(sequenceStep(["Alt", "H", "W"], 1, "h")).toBe("next");
        expect(sequenceStep(["Alt", "H", "W"], 2, "w")).toBe("done");
        expect(sequenceStep(["Alt", "H", "W"], 1, "x")).toBe("wrong");
    });

    it("leaves out shortcuts the browser keeps, such as Cmd+Shift+T on a Mac", () => {
        expect(ids(drillQueue(sample, "mac"))).not.toContain("sum");
        expect(ids(drillQueue(sample, "win"))).toContain("sum");
        expect(isReserved("Meta+T")).toBe(true);
        expect(isReserved("Control+Shift+KeyL")).toBe(false);
        for (const os of ["win", "mac"] as const)
            for (const x of drillQueue({ ...sample, items: ["lock", "sum", "fill"] }, os))
                expect(isReservedItem(x, os)).toBe(false);
    });
});

describe("drill keys", () => {
    const press = (code: string, key: string, mods: Partial<Record<string, boolean>> = {}) => ({
        code,
        key,
        ctrlKey: mods["ctrl"] ?? false,
        metaKey: mods["meta"] ?? false,
        altKey: mods["alt"] ?? false,
        shiftKey: mods["shift"] ?? false,
    });

    it("ignores plain letters and lone modifiers", () => {
        expect(pressedChord(press("KeyA", "a"))).toBeNull();
        expect(pressedChord(press("ControlLeft", "Control", { ctrl: true }))).toBeNull();
        expect(pressedChord(press("F2", "F2"))).toBe("F2");
    });

    it("matches the chord for the chosen keyboard only", () => {
        const ctrlD = pressedChord(press("KeyD", "d", { ctrl: true })) ?? "";
        const cmdD = pressedChord(press("KeyD", "d", { meta: true })) ?? "";
        expect(matchesShortcut(ctrlD, "fillDown", "win")).toBe(true);
        expect(matchesShortcut(ctrlD, "fillDown", "mac")).toBe(false);
        expect(matchesShortcut(cmdD, "fillDown", "mac")).toBe(true);
        const cur = pressedChord(press("Digit4", "$", { ctrl: true, shift: true })) ?? "";
        expect(matchesShortcut(cur, "currency", "win")).toBe(true);
        const sum = pressedChord(press("Equal", "=", { alt: true })) ?? "";
        expect(matchesShortcut(sum, "autoSum", "win")).toBe(true);
    });

    it("writes chords the way copy writes shortcuts", () => {
        for (const id of Object.keys(SHORTCUTS) as ShortcutId[])
            for (const os of ["win", "mac"] as const)
                expect(chordLabel(shortcutChord(id, os), os)).toBe(shortcutLabel(id, os));
    });

    it("adds a drill's answers to the stored history", () => {
        const now = new Date("2026-11-20T10:00:00Z");
        const next = nextHistory(
            { fill: { seen: 2, missed: 1, lastAt: "" } },
            [
                { id: "fill", name: "Fill down", times: [1.2, 0.8], misses: 1 },
                { id: "sum", name: "AutoSum", times: [], misses: 0 },
            ],
            now,
        );
        expect(next).toEqual({ fill: { seen: 5, missed: 2, lastAt: now.toISOString() } });
    });
});

describe("the exam-task sample", () => {
    it("passes every step when its solution is played", () => {
        const s = new StepSession(examTask.sample, { formats });
        for (let i = 0; i < examTask.sample.steps.length; i++) {
            const { unhandled } = replayStep(s);
            expect(unhandled, `step ${String(i)}`).toEqual([]);
            expect(s.state.passed, `step ${String(i)}`).toBe(true);
            s.next();
        }
        expect(s.state.done).toBe(true);
    });

    it("asks for SUM when the total is added up by hand", () => {
        const s = new StepSession(examTask.sample, { formats });
        s.next();
        s.state.sheet?.setInput("Sheet1", "D10", "=D2+D3+D4+D5+D6+D7+D8+D9");
        s.check();
        expect(messageText(s.state.feedback.message ?? { lead: "" }, "win")).toBe(
            "D10 gives the right kind of answer without SUM. This task asks for the SUM function.",
        );
        s.state.sheet?.setInput("Sheet1", "D10", "=SUM(D2:D8)");
        s.check();
        expect(messageText(s.state.feedback.message ?? { lead: "" }, "win")).toBe(
            "D10 shows 5650. The total should cover D2 to D9.",
        );
        expect(s.state.marks).toEqual({ D10: "wrong" });
    });

    it("keeps one table per sheet and toggles frozen panes", () => {
        const sheet = createSheet(ORDERS_SHEET);
        applyRibbon(sheet, "table", "A1:D9");
        applyRibbon(sheet, "table", "A1:E9");
        expect(sheet.engine.tables().map((t) => t.range)).toEqual(["A1:E9"]);
        applyRibbon(sheet, "freeze", "A2");
        expect(sheet.features().freeze["Sheet1"]).toEqual({ rows: 1, cols: 0 });
        applyRibbon(sheet, "freeze", "A2");
        expect(sheet.features().freeze["Sheet1"]).toEqual({ rows: 0, cols: 0 });
        applyRibbon(sheet, "cf", "D2:D9", { threshold: 1000 });
        expect(sheet.features().conditional[0]).toMatchObject({ range: "D2:D9", values: [1000] });
        expect(applyRibbon(sheet, "bold", "A1")).toBe(false);
    });
});

describe("task runs", () => {
    it("ticks each sample task off when the keys a person presses are played", () => {
        const sheet = createSheet(REVENUE_SHEET);
        const driver = new SheetDriver(sheet, "A1");
        const met = (i: number) => {
            const task = SAMPLE_TASKS[i];
            if (!task) throw new Error(`no task ${String(i)}`);
            return goalMet(task.goal, sheet, driver.selection);
        };
        driver.select("A25");
        expect(met(0)).toBe(true);
        driver.select("A1");
        expect(met(1)).toBe(true);
        driver.select("E2:E25");
        expect(met(2)).toBe(true);
        expect(met(3)).toBe(false);
        driver.apply({ do: "keys", shortcut: "fillDown" });
        expect(met(3)).toBe(true);
        driver.apply({ do: "keys", shortcut: "currency" });
        expect(met(4)).toBe(true);
        driver.select("A1:E25");
        expect(met(5)).toBe(true);
        driver.select("A1:E1");
        driver.apply({ do: "keys", shortcut: "bold" });
        expect(met(6)).toBe(true);
    });

    it("compares a finish with the stored best", () => {
        expect(runResult(12, null)).toEqual({ kind: "best", total: 12, faster: null });
        expect(runResult(12, 20)).toEqual({ kind: "best", total: 12, faster: 8 });
        expect(runResult(25, 20)).toEqual({ kind: "done", total: 25, slower: 5 });
        const targets = splitTargets(SAMPLE_TASKS, 42) ?? [];
        expect(targets.reduce((a, b) => a + b, 0)).toBeCloseTo(42);
        expect(splitTargets(SAMPLE_TASKS, null)).toBeNull();
    });
});

describe("cases", () => {
    it("reads its clock from the intro card and counts in m:ss", () => {
        expect(caseMinutes(caseFormat.sample)).toBe(12);
        expect(clockText(59)).toBe("0:59");
        expect(clockText(-3)).toBe("0:00");
        expect(clockText(725)).toBe("12:05");
    });

    it("offers no hints when the case turns them off", async () => {
        const s = new StepSession(caseFormat.sample, { formats, hints: false });
        expect(s.state.passed).toBe(true);
        s.next();
        expect(s.state.step.format).toBe("exam-task");
        expect(s.state.hintAvailable).toBe(false);
        s.state.sheet?.setInput("Sheet1", "D10", "=SUM(D2:D9)");
        await flush();
        expect(s.state.passed).toBe(true);
    });

    it("validates its intro card", () => {
        const intro = caseFormat.sample.steps[0];
        if (!intro || !caseFormat.is(intro)) throw new Error("no intro");
        expect(caseFormat.validate?.(intro)).toEqual([]);
        expect(caseFormat.validate?.({ ...intro, minutes: 0 })).toContain(
            "A case needs its minutes",
        );
    });
});
