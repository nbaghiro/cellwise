import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import type { SheetSpec } from "../core/sheet";
import { messageText } from "../core/text";
import { evaluateCheck } from "./index";
import type { CheckResult } from "./types";

const text = (r: CheckResult) => (r.ok ? "" : messageText(r.message, "win"));

const people: SheetSpec = {
    cells: {
        A1: "Region",
        B1: "Rep",
        C1: "Revenue",
        A2: "South",
        B2: "Ben",
        C2: 950,
        A3: "North",
        B3: "Ana",
        C3: 1200,
        A4: "North",
        B4: "Chen",
        C4: 780,
        A5: "East",
        B5: "Dee",
        C5: 1430,
    },
};

const sortCheck = {
    kind: "sort",
    range: "A1:C5",
    keys: [
        { column: "A", order: "asc" },
        { column: "C", order: "desc" },
    ],
} as const;

function write(sheet: ReturnType<typeof createSheet>, rows: (string | number)[][]) {
    sheet.batch(() => {
        rows.forEach((row, i) => {
            row.forEach((v, c) => {
                sheet.setInput("Sheet1", `${"ABC"[c] ?? "A"}${String(i + 2)}`, String(v));
            });
        });
    });
}

describe("the sort check", () => {
    it("fails on the starting order, naming a cell out of place", () => {
        const sheet = createSheet(people);
        const r = evaluateCheck(sortCheck, { sheet, initial: sheet.clone() });
        expect(text(r)).toBe(
            "A1:C5 isn't sorted yet. A3 is out of order. Sort by A A to Z, then C Z to A.",
        );
    });

    it("passes when sorted by both keys, however it was done", () => {
        const sheet = createSheet(people);
        const initial = sheet.clone();
        write(sheet, [
            ["East", "Dee", 1430],
            ["North", "Ana", 1200],
            ["North", "Chen", 780],
            ["South", "Ben", 950],
        ]);
        expect(evaluateCheck(sortCheck, { sheet, initial }).ok).toBe(true);
    });

    it("fails when only one column was sorted and rows came apart", () => {
        const sheet = createSheet(people);
        const initial = sheet.clone();
        write(sheet, [
            ["East", "Ben", 950],
            ["North", "Ana", 1200],
            ["North", "Chen", 780],
            ["South", "Dee", 1430],
        ]);
        expect(evaluateCheck(sortCheck, { sheet, initial })).toMatchObject({
            ok: false,
            reason: "rows",
        });
    });
});

describe("the filter check", () => {
    it("needs a filter on the column with the right values", () => {
        const sheet = createSheet(people);
        const check = { kind: "filter", range: "A1:C5", column: "A", values: ["North"] } as const;
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "There's no filter on the data yet. Select a cell in the table and turn on the filter.",
        );
        sheet.updateFeatures((f) => ({
            ...f,
            filter: { Sheet1: { range: "A1:C5", columns: { A: { values: ["South"] } } } },
        }));
        expect(evaluateCheck(check, { sheet })).toMatchObject({ reason: "mismatch" });
        sheet.updateFeatures((f) => ({
            ...f,
            filter: { Sheet1: { range: "A1:C5", columns: { A: { values: ["north"] } } } },
        }));
        expect(evaluateCheck(check, { sheet })).toMatchObject({ ok: false, reason: "hidden" });
        sheet.setRowHidden("Sheet1", 2, true);
        sheet.setRowHidden("Sheet1", 5, true);
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
    });

    it("reads a condition", () => {
        const sheet = createSheet(people);
        sheet.updateFeatures((f) => ({
            ...f,
            filter: {
                Sheet1: {
                    range: "A1:C5",
                    columns: { C: { condition: { operator: "greater", value: 1000 } } },
                },
            },
        }));
        sheet.setRowHidden("Sheet1", 2, true);
        sheet.setRowHidden("Sheet1", 4, true);
        const check = {
            kind: "filter",
            column: "C",
            condition: { operator: "greater", value: 1000 },
        } as const;
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
    });

    it("hides rows from SUBTOTAL once hidden", () => {
        const sheet = createSheet({
            ...people,
            cells: { ...people.cells, C7: "=SUBTOTAL(109,C2:C5)" },
        });
        sheet.setRowHidden("Sheet1", 2, true);
        expect(sheet.getValue("Sheet1", "C7")).toBe(3410);
    });
});

describe("the rows check", () => {
    const list = createSheet({
        cells: { A1: "Name", A2: "Ana", A3: "Ben", A4: "Ana", A5: "Chen" },
    });

    it("compares the rows left, ignoring blank rows at the end", () => {
        const check = {
            kind: "rows",
            range: "A2:A6",
            expect: [["Ana"], ["Ben"], ["Chen"]],
        } as const;
        expect(text(evaluateCheck(check, { sheet: list }))).toBe(
            "A2:A6 has 4 rows. It should have 3.",
        );
        const deduped = createSheet({ cells: { A2: "Ana", A3: "Ben", A4: "Chen" } });
        expect(evaluateCheck(check, { sheet: deduped }).ok).toBe(true);
    });

    it("accepts any order when asked", () => {
        const sheet = createSheet({ cells: { A2: "Chen", A3: "Ana", A4: "Ben" } });
        const check = {
            kind: "rows",
            range: "A2:A4",
            expect: [["Ana"], ["Ben"], ["Chen"]],
        } as const;
        expect(evaluateCheck(check, { sheet }).ok).toBe(false);
        expect(evaluateCheck({ ...check, order: "any" }, { sheet }).ok).toBe(true);
    });
});
