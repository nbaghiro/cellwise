import { findExercise } from "@cellwise/content";
import { describe, expect, it } from "vitest";
import { recheck, SubmittedSheet } from "./recheck";

const lockIt = findExercise("formulas/lock-it-with-dollar")?.exercise;
const rows = [2, 3, 4, 5, 6];
const solved: Record<string, string> = {
    ...Object.fromEntries(rows.map((r) => [`D${String(r)}`, `=B${String(r)}*C${String(r)}`])),
    ...Object.fromEntries(rows.map((r) => [`E${String(r)}`, `=D${String(r)}*$G$1`])),
    E7: "=SUM(E2:E6)",
};

describe("the server re-check", () => {
    if (!lockIt) throw new Error("Lock it with $ is missing from the catalogue");

    it("passes the sheet a learner leaves when they finish", () => {
        expect(recheck(lockIt, solved)).toBe(true);
    });

    it("fails when the tax rate slides as the formula fills", () => {
        const slid = { ...solved, E3: "=D3*G2", E4: "=D4*G3" };
        expect(recheck(lockIt, slid)).toBe(false);
    });

    it("fails typed numbers in place of formulas", () => {
        expect(recheck(lockIt, { ...solved, E7: 34.4 })).toBe(false);
    });

    it("fails a sheet that writes a locked cell or a sheet that isn't there", () => {
        expect(recheck(lockIt, { ...solved, B2: 0 })).toBe(false);
        expect(recheck(lockIt, { ...solved, "Nowhere!A1": 1 })).toBe(false);
    });

    it("reads cell addresses only", () => {
        expect(SubmittedSheet.safeParse({ D2: "=B2*C2", "Sheet2!E7": 3 }).success).toBe(true);
        expect(SubmittedSheet.safeParse({ "D2:D6": "=B2*C2" }).success).toBe(false);
        expect(SubmittedSheet.safeParse({ D2: { formula: "=1" } }).success).toBe(false);
    });
});
