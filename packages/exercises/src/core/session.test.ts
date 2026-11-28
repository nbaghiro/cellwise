import { describe, expect, it } from "vitest";
import type { Check } from "../checks/types";
import { defineFormat } from "./format";
import type { FormatDefinition } from "./format";
import { replayStep, SheetDriver } from "./replay";
import { StepSession } from "./session";
import { createSheet } from "./sheet";
import { messageText } from "./text";
import type { ExerciseDefinition, StepBase } from "./types";

// Live checks run on the microtask after an edit, which comes before this one.
const flush = () => Promise.resolve();

const base = { icon: "square", family: "learn" as const, description: "Test." };
const sample = { format: "guided", steps: [{ format: "guided", title: "x" }] };
const guided = defineFormat({
    ...base,
    id: "guided",
    label: "Guided build",
    kicker: "Do it",
    sample,
});
const challenge = defineFormat({
    ...base,
    id: "challenge",
    label: "Formula challenge",
    kicker: "Challenge",
    live: false,
    idle: () => "Any correct method passes. Press Check when you're ready.",
    sample,
});
const concept = defineFormat({
    ...base,
    id: "concept",
    label: "Concept",
    kicker: "New idea",
    checked: false,
    idle: () => "Try the example on the right, then continue.",
    sample,
});
const FORMATS: Record<string, FormatDefinition> = { guided, challenge, concept };
const formats = (id: string) => FORMATS[id];

const subtotal: Check = {
    kind: "value",
    cells: "D2",
    expect: { formula: "=B2*C2" },
    formula: true,
    changes: [{ set: { B2: 7 }, label: "the price changed" }],
};

const lesson: ExerciseDefinition = {
    format: "guided",
    sheet: { cells: { B2: 4.5, C2: 12, B3: 1.2, C3: 40 }, formats: { D2: { number: "currency" } } },
    steps: [
        { format: "concept", title: "Idea" },
        {
            format: "guided",
            title: "Subtotal for one row",
            checks: [subtotal],
            cells: ["D2"],
            pass: { lead: "Right: $54.00." },
            hints: ["Select `D2`.", "Type `=B2*C2`.", "`=B2*C2`, then Enter."],
            solution: [{ do: "enter", cell: "D2", text: "=B2*C2" }],
        },
        {
            format: "challenge",
            title: "Fill it down",
            sheet: "keep",
            checks: [
                { kind: "value", cells: "D2:D3", expect: { formula: "=B2*C2" }, formula: true },
            ],
            solution: [
                { do: "select", range: "D2:D3" },
                { do: "keys", shortcut: "fillDown" },
            ],
        },
    ],
};

describe("a step session", () => {
    it("starts an unchecked step ready to continue, with its idle line", () => {
        const s = new StepSession(lesson, { formats });
        expect(s.state.passed).toBe(true);
        expect(s.state.primary).toEqual({ label: "Continue", enabled: true });
        expect(s.state.feedback).toMatchObject({
            state: "idle",
            idle: "Try the example on the right, then continue.",
        });
        expect(s.state.hintAvailable).toBe(false);
        s.primary();
        expect(s.state.index).toBe(1);
        expect(s.state.misses).toBe(0);
        expect(s.state.primary.label).toBe("Check");
    });

    it("passes a live step as soon as the sheet is right, and says why it isn't before that", async () => {
        const s = new StepSession(lesson, { formats });
        s.next();
        const sheet = s.state.sheet;
        if (!sheet) throw new Error("no sheet");
        sheet.setInput("Sheet1", "D2", "54");
        await flush();
        expect(s.state.feedback.state).toBe("live");
        expect(messageText(s.state.feedback.message ?? { lead: "" }, "win")).toContain(
            "D2 holds a typed value.",
        );
        expect(s.state.misses).toBe(0);
        sheet.setInput("Sheet1", "D2", "=B2*C2");
        await flush();
        expect(s.state.passed).toBe(true);
        expect(s.state.feedback).toMatchObject({
            state: "ok",
            message: { lead: "Right: $54.00." },
        });
        expect(s.state.marks).toEqual({ D2: "ok" });
        expect(s.state.primary.label).toBe("Continue");
    });

    it("counts a miss on a failed Check and marks the cell", () => {
        const s = new StepSession(lesson, { formats });
        s.next();
        s.state.sheet?.setInput("Sheet1", "D2", "=B2+C2");
        s.check();
        expect(s.state.misses).toBe(1);
        expect(s.state.feedback.state).toBe("bad");
        expect(s.state.marks).toEqual({ D2: "wrong" });
    });

    it("gives three hint levels and counts them", () => {
        const s = new StepSession(lesson, { formats });
        s.next();
        s.hint();
        expect(s.state.feedback).toMatchObject({
            state: "idle",
            kind: "hint",
            message: { lead: "Nudge." },
        });
        s.hint();
        s.hint();
        expect(s.state.feedback.message).toEqual({
            lead: "The answer.",
            detail: "`=B2*C2`, then Enter.",
        });
        expect(s.state.hints).toBe(3);
    });

    it("keeps the sheet between steps and waits for Check on a non-live format", async () => {
        const s = new StepSession(lesson, { formats });
        s.next();
        const first = s.state.sheet;
        first?.setInput("Sheet1", "D2", "=B2*C2");
        await flush();
        s.next();
        expect(s.state.sheet).toBe(first);
        expect(s.state.feedback.idle).toBe(
            "Any correct method passes. Press Check when you're ready.",
        );
        first?.setInput("Sheet1", "D3", "=B3*C3");
        await flush();
        expect(s.state.passed).toBe(false);
        s.primary();
        expect(s.state.passed).toBe(true);
        expect(s.state.primary.label).toBe("Finish");
    });

    it("lets a renderer take over Check, and finishes with stats", () => {
        let done = false;
        const quiz: ExerciseDefinition = {
            format: "guided",
            steps: [{ format: "guided", title: "Pick" }],
        };
        const s = new StepSession(quiz, {
            formats,
            onDone: () => {
                done = true;
            },
        });
        s.bind({
            check: () => {
                s.note({ lead: "Pick an answer first." });
            },
        });
        s.primary();
        expect(s.state.feedback).toMatchObject({ kind: "note", state: "idle" });
        s.bind({
            check: () => {
                s.fail({ lead: "Not that one." });
            },
        });
        s.primary();
        s.bind({
            check: () => {
                s.pass({ lead: "Right." });
            },
        });
        s.primary();
        expect(s.state.misses).toBe(1);
        expect(s.state.firstTry).toEqual([false]);
        s.primary();
        expect(done).toBe(true);
        expect(s.state.done).toBe(true);
    });

    it("replays solutions without a browser", () => {
        const s = new StepSession(lesson, { formats });
        s.next();
        expect(replayStep(s).unhandled).toEqual([]);
        expect(s.state.passed).toBe(true);
        s.next();
        expect(replayStep(s).unhandled).toEqual([]);
        expect(s.state.passed).toBe(true);
        expect(s.state.sheet?.getFormula("Sheet1", "D3")).toBe("=B3*C3");
    });

    it("reports what it can't replay, and a typed answer fails", () => {
        const guidedStep: StepBase = lesson.steps[1] ?? { format: "guided", title: "" };
        const typed: ExerciseDefinition = {
            ...lesson,
            steps: [
                {
                    ...guidedStep,
                    solution: [
                        { do: "enter", cell: "D2", text: "54" },
                        { do: "press", key: "Tab" },
                    ],
                },
            ],
        };
        const s = new StepSession(typed, { formats });
        expect(replayStep(s).unhandled).toEqual([{ do: "press", key: "Tab" }]);
        expect(s.state.passed).toBe(false);
        expect(s.state.misses).toBe(1);
    });
});

describe("the sheet driver", () => {
    it("fills, formats and sums like the grid's shortcuts", () => {
        const sheet = createSheet({
            cells: { A1: 1, A2: 2, A3: 3, B1: "=A1*2" },
            formats: { B1: { number: "currency" } },
        });
        const d = new SheetDriver(sheet);
        d.select("B1:B3");
        d.apply({ do: "keys", shortcut: "fillDown" });
        expect(sheet.getFormula("Sheet1", "B3")).toBe("=A3*2");
        expect(sheet.display("Sheet1", "B3")).toBe("$6.00");
        d.select("A4");
        d.apply({ do: "keys", shortcut: "autoSum" });
        expect(sheet.getFormula("Sheet1", "A4")).toBe("=SUM(A1:A3)");
        d.select("A1:A2");
        d.apply({ do: "keys", shortcut: "percent" });
        expect(sheet.display("Sheet1", "A2")).toBe("200%");
        expect(d.apply({ do: "keys", shortcut: "undo" })).toBe(false);
    });

    it("names the selection from the Name Box and clears cells with Delete", () => {
        const sheet = createSheet({ cells: { A1: 0.08, B1: 50, B2: "x" } });
        const d = new SheetDriver(sheet);
        d.apply({ do: "select", range: "A1" });
        d.apply({ do: "click", testid: "grid-name-box" });
        d.apply({ do: "type", text: "TaxRate" });
        expect(d.apply({ do: "press", key: "Enter" })).toBe(true);
        expect(sheet.resolveName("TaxRate")).toEqual({ sheet: "Sheet1", range: "A1" });
        d.apply({ do: "enter", cell: "C1", text: "=B1*TaxRate" });
        expect(sheet.getValue("Sheet1", "C1")).toBe(4);
        d.apply({ do: "click", testid: "grid-name-box" });
        d.apply({ do: "type", text: "B2" });
        d.apply({ do: "press", key: "Enter" });
        expect(d.selection).toBe("B2");
        d.apply({ do: "press", key: "Delete" });
        expect(sheet.getInput("Sheet1", "B2")).toBe("");
    });

    it("leaves locked cells alone and reports the action as unplayable", () => {
        const sheet = createSheet({ cells: { A1: 1, A2: 2, B1: "=A1" }, locked: ["A1:A2", "B2"] });
        const d = new SheetDriver(sheet);
        expect(d.apply({ do: "enter", cell: "A1", text: "9" })).toBe(false);
        expect(sheet.getValue("Sheet1", "A1")).toBe(1);
        d.select("B1:B3");
        expect(d.apply({ do: "keys", shortcut: "fillDown" })).toBe(false);
        expect(sheet.getInput("Sheet1", "B2")).toBe("");
        expect(sheet.getFormula("Sheet1", "B3")).toBe("=A3");
        expect(d.apply({ do: "enter", cell: "C1", text: "=A1+A2" })).toBe(true);
    });
});
