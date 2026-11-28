import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import { messageText } from "../core/text";
import { evaluateCheck, normalizeRef } from "./index";
import type { CheckResult } from "./types";

const text = (r: CheckResult) => (r.ok ? "" : messageText(r.message, "win"));

describe("the name check", () => {
    it("normalizes references", () => {
        expect(normalizeRef("='My sheet'!$G$1")).toBe("MY SHEET!G1");
        expect(normalizeRef("sheet1!g1:g4")).toBe("SHEET1!G1:G4");
    });

    it("finds the name and what it covers", () => {
        const sheet = createSheet({ cells: { G1: 0.08, D2: 10, E2: "=D2*$G$1" } });
        const check = { kind: "name", name: "TaxRate", refersTo: "G1", usedIn: "E2" } as const;
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "There's no name TaxRate yet. Select the cells, type the name in the Name Box and press Enter.",
        );
        sheet.engine.defineName("TaxRate", "=Sheet1!$G$2");
        expect(evaluateCheck(check, { sheet })).toMatchObject({ reason: "mismatch" });
        sheet.engine.defineName("TaxRate", "=Sheet1!$G$1");
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "E2 doesn't use TaxRate. Write TaxRate in the formula instead of the address.",
        );
        sheet.setInput("Sheet1", "E2", "=D2*taxrate");
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
        expect(sheet.getValue("Sheet1", "E2")).toBeCloseTo(0.8);
    });

    it("sets up names from the starting workbook", () => {
        const sheet = createSheet({ cells: { C2: 1, C3: 2 }, names: { Units: "C2:C3" } });
        expect(
            evaluateCheck({ kind: "name", name: "units", refersTo: "Sheet1!C2:C3" }, { sheet }).ok,
        ).toBe(true);
        expect(evaluateCheck({ kind: "name", name: "Units", scope: "Sheet1" }, { sheet }).ok).toBe(
            false,
        );
    });
});

describe("the table check", () => {
    it("checks a table's name and range", () => {
        const sheet = createSheet({ cells: { A1: "Item", B1: "Qty", A2: "Pens", B2: 4 } });
        const check = { kind: "table", name: "Orders", range: "A1:B2" } as const;
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "There's no table on A1:B2 yet. Select the data and use Format as Table.",
        );
        sheet.engine.addTable("Table1", "Sheet1", "A1:B2");
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "The table is called Table1. Rename it Orders on the Table Design tab.",
        );
        const named = createSheet({
            cells: { A1: "Item", A2: "Pens", A3: "Tape" },
            tables: [{ name: "Orders", range: "A1:A2" }],
        });
        expect(evaluateCheck({ ...check, range: "A1:A3" }, { sheet: named })).toMatchObject({
            reason: "mismatch",
        });
        expect(evaluateCheck({ kind: "table", name: "orders" }, { sheet: named }).ok).toBe(true);
    });
});
