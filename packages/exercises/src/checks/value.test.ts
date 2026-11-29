import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import { messageText } from "../core/text";
import { evaluateCheck } from "./index";
import type { Check, CheckResult } from "./types";

// The order sheet from the reference's "Lock it with $" lesson.
const order = () =>
    createSheet({
        cells: {
            A1: "Item",
            B1: "Price",
            C1: "Qty",
            D1: "Subtotal",
            E1: "Tax",
            G1: 0.08,
            B2: 4.5,
            C2: 12,
            B3: 1.2,
            C3: 40,
            B4: 8,
            C4: 3,
        },
        formats: {
            D2: { number: "currency" },
            D3: { number: "currency" },
            D4: { number: "currency" },
        },
    });

const text = (r: CheckResult) => (r.ok ? "" : messageText(r.message, "win"));

const subtotal: Check = {
    kind: "value",
    cells: "D2",
    expect: { formula: "=B2*C2" },
    formula: true,
    changes: [{ set: { B2: 7 }, label: "the price in B2 changed to $7.00" }],
};

describe("the value check", () => {
    it("names an empty first cell and says how to start", () => {
        const r = evaluateCheck(subtotal, { sheet: order() });
        expect(r.ok).toBe(false);
        expect(text(r)).toBe("D2 is empty. Start with = and build your formula.");
        expect(r.ok ? [] : r.cells).toEqual(["D2"]);
    });

    it("rejects a typed value where a formula is asked for", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "54");
        const r = evaluateCheck(subtotal, { sheet });
        expect(r.ok ? "" : r.reason).toBe("typed");
        expect(text(r)).toContain("D2 holds a typed value.");
    });

    it("rejects a constant written as a formula", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "=54");
        const r = evaluateCheck({ ...subtotal, changes: [] }, { sheet });
        expect(r.ok ? "" : r.reason).toBe("typed");
        sheet.setInput("Sheet1", "D2", "=4.5*12");
        const sum = evaluateCheck({ ...subtotal, changes: [] }, { sheet });
        expect(sum.ok ? "" : sum.reason).toBe("typed");
    });

    it("passes the right formula and marks its cells", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "=B2*C2");
        expect(evaluateCheck(subtotal, { sheet })).toEqual({ ok: true, cells: ["D2"] });
    });

    it("shows the wrong value in the cell's format", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "=B2+C2");
        expect(text(evaluateCheck(subtotal, { sheet }))).toBe(
            "D2 shows $16.50. It should be $54.00.",
        );
    });

    it("catches a formula with the answer typed in when inputs change", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "=54+0*B2");
        const r = evaluateCheck(subtotal, { sheet });
        expect(r.ok ? "" : r.reason).toBe("stale");
        expect(text(r)).toBe(
            "Right answer, but it doesn't follow the data. When the price in B2 changed to $7.00, D2 showed $54.00 instead of $84.00. Use ranges and references rather than fixed cells or numbers.",
        );
    });

    it("fills a formula expectation down a range", () => {
        const sheet = order();
        const fill: Check = {
            kind: "value",
            cells: "D2:D4",
            expect: { formula: "=B2*C2" },
            formula: true,
        };
        sheet.setInput("Sheet1", "D2", "=B2*C2");
        sheet.setInput("Sheet1", "D3", "=B3*C3");
        expect(text(evaluateCheck(fill, { sheet }))).toBe(
            "D4 is empty. Fill your formula from D2 to D4.",
        );
        sheet.setInput("Sheet1", "D4", "=B4*C4");
        expect(evaluateCheck(fill, { sheet }).ok).toBe(true);
    });

    it("leaves the learner's sheet alone while it re-runs", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "=B2*C2");
        evaluateCheck(subtotal, { sheet });
        expect(sheet.getValue("Sheet1", "B2")).toBe(4.5);
        expect(sheet.getValue("Sheet1", "D2")).toBe(54);
    });

    it("accepts constants, lists, errors and a tolerance", () => {
        const sheet = createSheet({ cells: { A1: 1, A2: "x", A3: "=1/0", A4: 0.3333 } });
        expect(
            evaluateCheck({ kind: "value", cells: "A1:A2", expect: [1, "x"] }, { sheet }).ok,
        ).toBe(true);
        expect(evaluateCheck({ kind: "value", cells: "A3", expect: "#DIV/0!" }, { sheet }).ok).toBe(
            true,
        );
        expect(evaluateCheck({ kind: "value", cells: "A4", expect: 1 / 3 }, { sheet }).ok).toBe(
            false,
        );
        expect(
            evaluateCheck(
                { kind: "value", cells: "A4", expect: 1 / 3, tolerance: 0.001 },
                { sheet },
            ).ok,
        ).toBe(true);
        expect(text(evaluateCheck({ kind: "value", cells: "A3", expect: 2 }, { sheet }))).toBe(
            "A3 shows #DIV/0!. Check which cells the formula reads.",
        );
    });

    it("fails a formula where the check wants a pasted value", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "G2", "=D2");
        const check: Check = { kind: "value", cells: "G2", expect: 3, constant: true };
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "G2 still holds a formula. Paste it as a value, so it stays put when its source changes.",
        );
        sheet.setInput("Sheet1", "G2", "3");
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
    });

    it("uses an author's message for a reason, with placeholders", () => {
        const sheet = order();
        sheet.setInput("Sheet1", "D2", "54");
        const check: Check = {
            ...subtotal,
            messages: {
                typed: { lead: "{cell} holds a typed number.", detail: "Point at the cells." },
            },
        };
        expect(text(evaluateCheck(check, { sheet }))).toBe(
            "D2 holds a typed number. Point at the cells.",
        );
    });

    it("reads cells on other sheets", () => {
        const sheet = createSheet({
            sheets: [
                { name: "Summary", cells: { B2: "=Prices!B2*2" } },
                { name: "Prices", cells: { B2: 5 } },
            ],
        });
        const check: Check = {
            kind: "value",
            cells: "Summary!B2",
            expect: 10,
            changes: [{ set: { "Prices!B2": 6 }, label: "the price changed" }],
        };
        expect(evaluateCheck(check, { sheet }).ok).toBe(false);
        expect(evaluateCheck({ ...check, changes: [] }, { sheet }).ok).toBe(true);
    });

    it("reads the values a spilling formula fills in", () => {
        const sheet = createSheet({
            cells: { A1: "North", A2: "South", A3: "North", C1: "=UNIQUE(A1:A3)" },
        });
        const spill: Check = { kind: "value", cells: "C1:C2", expect: ["North", "South"] };
        expect(evaluateCheck(spill, { sheet }).ok).toBe(true);
        expect(evaluateCheck({ ...spill, formula: true }, { sheet }).ok).toBe(true);
        sheet.setInput(sheet.firstSheet, "C2", "South");
        const blocked = evaluateCheck({ ...spill, formula: true }, { sheet });
        expect(blocked.ok).toBe(false);
    });
});
