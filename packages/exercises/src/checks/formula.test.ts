import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import { messageText } from "../core/text";
import { evaluateCheck } from "./index";
import type { Check, CheckResult } from "./types";

const sheet = (cells: Record<string, string | number>) =>
    createSheet({ cells: { G1: 0.08, D2: 54, D3: 48, D4: 24, ...cells } });

const text = (r: CheckResult) => (r.ok ? "" : messageText(r.message, "win"));

const lock: Check = {
    kind: "formula",
    cells: "E2:E4",
    refs: [
        { ref: "D2", style: "relative" },
        { ref: "G1", style: "absolute" },
    ],
    noNumbers: [0.08],
};

describe("the formula check", () => {
    it("passes a locked rate filled down", () => {
        const s = sheet({ E2: "=D2*$G$1", E3: "=D3*$G$1", E4: "=D4*$G$1" });
        expect(evaluateCheck(lock, { sheet: s })).toEqual({ ok: true, cells: ["E2", "E3", "E4"] });
    });

    it("says where a rate slid when it wasn't locked", () => {
        const s = sheet({ E2: "=D2*G1", E3: "=D3*G2", E4: "=D4*G3" });
        const r = evaluateCheck(lock, { sheet: s });
        expect(r.ok ? "" : r.reason).toBe("reference");
        expect(text(r)).toBe(
            "E2 reads G1. It should read G1 with both $ signs, so it stays put when filled.",
        );
        const later = sheet({ E2: "=D2*$G$1", E3: "=D3*G2", E4: "=D4*$G$1" });
        expect(text(evaluateCheck(lock, { sheet: later }))).toBe(
            "E3 reads G2. It should read G1 with both $ signs, so it stays put when filled.",
        );
    });

    it("tells mixed references apart", () => {
        const s = sheet({ E2: "=D2*G$1", E3: "=D3*G$1", E4: "=D4*G$1" });
        const row: Check = { kind: "formula", cells: "E2:E4", refs: [{ ref: "G1", style: "row" }] };
        expect(evaluateCheck(row, { sheet: s }).ok).toBe(true);
        const col: Check = { kind: "formula", cells: "E2", refs: [{ ref: "G1", style: "column" }] };
        expect(evaluateCheck(col, { sheet: s }).ok).toBe(false);
        expect(
            evaluateCheck({ ...col, refs: [{ ref: "G1", style: "any" }] }, { sheet: s }).ok,
        ).toBe(true);
    });

    it("catches a number typed into the formula, including as a percentage", () => {
        const typed = sheet({ E2: "=D2*0.08", E3: "=D3*8%", E4: "=D4*$G$1" });
        const numbers: Check = { kind: "formula", cells: "E2:E3", noNumbers: [0.08] };
        expect(text(evaluateCheck(numbers, { sheet: typed }))).toBe(
            "E2 has 0.08 typed into the formula. If it changes, every formula needs editing. Point at the cell that holds it instead.",
        );
        const percent = sheet({ E3: "=D3*8%" });
        expect(evaluateCheck({ ...numbers, cells: "E3" }, { sheet: percent }).ok).toBe(false);
        const any = sheet({ E2: "=D2*2" });
        expect(
            evaluateCheck({ kind: "formula", cells: "E2", noNumbers: true }, { sheet: any }).ok,
        ).toBe(false);
    });

    it("checks the functions used and avoided", () => {
        const s = createSheet({
            cells: { A1: 1, A2: 2, B1: "=SUM(A1:A2)", B2: "=A1+A2", B3: "=xlookup(1,A1:A2,A1:A2)" },
        });
        expect(
            evaluateCheck({ kind: "formula", cells: "B1", functions: ["sum"] }, { sheet: s }).ok,
        ).toBe(true);
        expect(
            text(evaluateCheck({ kind: "formula", cells: "B2", functions: ["SUM"] }, { sheet: s })),
        ).toBe("B2 doesn't use SUM. The task asks for SUM here.");
        expect(
            evaluateCheck(
                { kind: "formula", cells: "B3", anyOf: ["VLOOKUP", "XLOOKUP"] },
                { sheet: s },
            ).ok,
        ).toBe(true);
        expect(
            evaluateCheck({ kind: "formula", cells: "B1", avoid: ["SUM"] }, { sheet: s }).ok,
        ).toBe(false);
    });

    it("rejects typed values and empty cells", () => {
        const s = createSheet({ cells: { A1: 5 } });
        const check: Check = { kind: "formula", cells: "A1:A2" };
        expect(evaluateCheck(check, { sheet: s }).ok ? "" : "typed").toBe("typed");
        s.setInput("Sheet1", "A1", "=1+1");
        expect(text(evaluateCheck(check, { sheet: s }))).toBe(
            "A2 is empty. Start with = and build your formula.",
        );
    });

    it("applies banned patterns with their own message", () => {
        const s = createSheet({ cells: { E2: "=2590" } });
        const check: Check = {
            kind: "formula",
            cells: "E2",
            banned: [
                { pattern: "^=\\s*2590\\s*$", message: { lead: "E2 has the answer typed in." } },
            ],
        };
        expect(text(evaluateCheck(check, { sheet: s }))).toBe("E2 has the answer typed in.");
    });

    it("requires a calculation when asked", () => {
        const s = createSheet({ cells: { A1: 1, B1: "=A1", B2: "=A1*2" } });
        expect(
            evaluateCheck({ kind: "formula", cells: "B1", calculates: true }, { sheet: s }).ok,
        ).toBe(false);
        expect(
            evaluateCheck({ kind: "formula", cells: "B2", calculates: true }, { sheet: s }).ok,
        ).toBe(true);
    });
});
