import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import { messageText } from "../core/text";
import { evaluateCheck, highlighted, isProtected } from "./index";
import type { CheckResult } from "./types";

const text = (r: CheckResult) => (r.ok ? "" : messageText(r.message, "win"));

describe("the protection check", () => {
    it("needs the sheet protected with the inputs unlocked", () => {
        const sheet = createSheet({ cells: { B2: 5, B3: "=B2*2" } });
        const check = { kind: "protection", unlocked: "B2", locked: "B3" } as const;
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "Sheet1 isn't protected yet. Use Protect Sheet on the Review tab.",
        );
        sheet.updateFeatures((f) => ({ ...f, protection: { Sheet1: { on: true, unlocked: [] } } }));
        expect(text(evaluateCheck(check, { sheet }))).toContain("B2 is locked.");
        sheet.updateFeatures((f) => ({
            ...f,
            protection: { Sheet1: { on: true, unlocked: ["B2:B3"] } },
        }));
        expect(text(evaluateCheck(check, { sheet }))).toContain("B3 isn't locked.");
        sheet.updateFeatures((f) => ({
            ...f,
            protection: { Sheet1: { on: true, unlocked: ["B2"] } },
        }));
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
        expect(isProtected(sheet, "Sheet1", "B3")).toBe(true);
        expect(isProtected(sheet, "Sheet1", "B2")).toBe(false);
        expect(evaluateCheck({ ...check, password: true }, { sheet }).ok).toBe(false);
    });
});

describe("the page setup check", () => {
    it("compares only the settings asked for", () => {
        const sheet = createSheet();
        const check = {
            kind: "pageSetup",
            setup: { orientation: "landscape", printArea: "A1:F20", fit: { wide: 1, tall: 1 } },
        } as const;
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "The orientation isn't set as asked. Open Page Setup and compare it with the task.",
        );
        sheet.updateFeatures((f) => ({
            ...f,
            pageSetup: {
                Sheet1: {
                    orientation: "landscape",
                    printArea: "$A$1:$F$20",
                    fit: { wide: 1, tall: 1 },
                    paper: "a4",
                },
            },
        }));
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
        expect(
            evaluateCheck({ kind: "pageSetup", setup: { orientation: "portrait" } }, { sheet }).ok,
        ).toBe(false);
    });
});

describe("the freeze check", () => {
    it("checks frozen rows and columns", () => {
        const sheet = createSheet();
        expect(text(evaluateCheck({ kind: "freeze", rows: 1, cols: 0 }, { sheet }))).toBe(
            "The panes aren't frozen as asked. Freeze the top row from the View tab.",
        );
        sheet.updateFeatures((f) => ({ ...f, freeze: { Sheet1: { rows: 1, cols: 0 } } }));
        expect(evaluateCheck({ kind: "freeze", rows: 1, cols: 0 }, { sheet }).ok).toBe(true);
    });
});

describe("the chart check", () => {
    it("checks the chart type and its range", () => {
        const sheet = createSheet();
        expect(evaluateCheck({ kind: "chart", type: "column" }, { sheet }).ok).toBe(false);
        sheet.updateFeatures((f) => ({
            ...f,
            charts: [{ sheet: "Sheet1", type: "pie", range: "B1:B13" }],
        }));
        expect(text(evaluateCheck({ kind: "chart", type: ["column", "bar"] }, { sheet }))).toBe(
            "A pie chart. Pick the chart the task asks for.",
        );
        expect(text(evaluateCheck({ kind: "chart", range: "A1:B13" }, { sheet }))).toBe(
            "The chart reads B1:B13. It should read A1:B13.",
        );
    });
});

describe("the conditional formatting check", () => {
    const sales = () => createSheet({ cells: { B2: 900, B3: 1200, B4: 1500, H1: 1000 } });

    it("passes a rule with the right type and threshold, typed or read from a cell", () => {
        const sheet = sales();
        const check = {
            kind: "conditional",
            cells: "B2:B4",
            type: "cellIs",
            operator: "greater",
            values: [1000],
        } as const;
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "B2:B4 has no conditional formatting rule yet. Select B2:B4 and add the rule.",
        );
        sheet.updateFeatures((f) => ({
            ...f,
            conditional: [
                {
                    sheet: "Sheet1",
                    range: "B2:B4",
                    type: "cellIs",
                    operator: "greater",
                    values: [1000],
                },
            ],
        }));
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
        expect(evaluateCheck({ ...check, values: ["=$H$1"] }, { sheet })).toMatchObject({
            reason: "mismatch",
        });
        sheet.updateFeatures((f) => ({
            ...f,
            conditional: [
                {
                    sheet: "Sheet1",
                    range: "B2:B4",
                    type: "cellIs",
                    operator: "greater",
                    values: ["=H1"],
                },
            ],
        }));
        expect(evaluateCheck({ ...check, values: ["=$H$1"] }, { sheet }).ok).toBe(true);
    });

    it("works out which cells a rule highlights, following the values", () => {
        const sheet = sales();
        const rule = {
            sheet: "Sheet1",
            range: "B2:B4",
            type: "cellIs",
            operator: "greater",
            values: ["=$H$1"],
        } as const;
        expect(highlighted(sheet, rule)).toEqual(["B3", "B4"]);
        sheet.setInput("Sheet1", "H1", "1300");
        expect(highlighted(sheet, rule)).toEqual(["B4"]);
        expect(
            highlighted(sheet, { sheet: "Sheet1", range: "B2:B4", type: "top", count: 1 }),
        ).toEqual(["B4"]);
        const dupes = createSheet({ cells: { A1: "x", A2: "y", A3: "X" } });
        expect(highlighted(dupes, { sheet: "Sheet1", range: "A1:A3", type: "duplicate" })).toEqual([
            "A1",
            "A3",
        ]);
    });
});
