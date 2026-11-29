import { describe, expect, it } from "vitest";
import { EngineWorkbook } from "./engine";
import type { WorkbookChange } from "./port";

const S = "Sheet1";

describe("EngineWorkbook", () => {
    it("calculates formulas and shows values with their formats", () => {
        const wb = new EngineWorkbook({
            sheets: [
                {
                    name: S,
                    cells: { A1: "4.5", A2: "12", A3: "=A1*A2" },
                    formats: { A3: { number: "currency" } },
                },
            ],
        });
        expect(wb.getValue(S, "A3")).toBe(54);
        expect(wb.display(S, "A3")).toBe("$54.00");
        expect(wb.getFormula(S, "A3")).toBe("=A1*A2");
        expect(wb.getInput(S, "A1")).toBe("4.5");
        wb.setInput(S, "A1", "5");
        expect(wb.display(S, "A3")).toBe("$60.00");
    });

    it("reads where a HYPERLINK cell points", () => {
        const wb = new EngineWorkbook({
            sheets: [
                {
                    name: S,
                    cells: {
                        A1: "Q2",
                        B1: '=HYPERLINK("#Q1!A1","Go to Q1")',
                        B2: '=HYPERLINK("#"&A1&"!A1",UPPER("go"))',
                        B3: "=A1",
                    },
                },
            ],
        });
        expect(wb.getValue(S, "B1")).toBe("Go to Q1");
        expect(wb.linkAt(S, "B1")).toBe("#Q1!A1");
        expect(wb.linkAt(S, "B2")).toBe("#Q2!A1");
        expect(wb.linkAt(S, "B3")).toBeNull();
    });

    it("turns engine errors into port errors and keeps typed text", () => {
        const wb = new EngineWorkbook({ sheets: [{ name: S }] });
        wb.setInput(S, "A1", "=1/0");
        wb.setInput(S, "A2", "'42");
        expect(wb.getValue(S, "A1")).toEqual({ kind: "error", code: "#DIV/0!" });
        expect(wb.getValue(S, "A2")).toBe("42");
        expect(wb.getInput(S, "A2")).toBe("'42");
        wb.setInput(S, "A2", "");
        expect(wb.getInput(S, "A2")).toBe("");
        expect(wb.usedCells(S)).toEqual(["A1"]);
    });

    it("shows the format a typed value implies until one is set", () => {
        const wb = new EngineWorkbook({ sheets: [{ name: S }] });
        wb.setInput(S, "A1", "12%");
        expect(wb.display(S, "A1")).toBe("12%");
        wb.setFormat(S, "A1", { number: "integer" });
        expect(wb.display(S, "A1")).toBe("0");
    });

    it("recalculates once for a batch and reports the change", () => {
        const wb = new EngineWorkbook({ sheets: [{ name: S, cells: { C1: "=A1+B1" } }] });
        const changes: WorkbookChange[] = [];
        wb.onChange((change) => changes.push(change));
        wb.batch(() => {
            wb.setInput(S, "A1", "2");
            wb.setInput(S, "B1", "3");
            expect(wb.getInput(S, "A1")).toBe("2");
        });
        expect(wb.getValue(S, "C1")).toBe(5);
        expect(changes).toHaveLength(1);
    });

    it("defines a name from the Name Box and recalculates the cells that use it", () => {
        const wb = new EngineWorkbook({
            sheets: [{ name: S, cells: { A1: 0.1, B1: "=50*Rate" } }],
        });
        const changes: WorkbookChange[] = [];
        wb.onChange((c) => changes.push(c));
        expect(wb.defineName("Rate", S, "A1")).toBe(true);
        expect(wb.getValue(S, "B1")).toBe(5);
        expect(changes).toContainEqual({ kind: "all" });
        expect(wb.defineName("B2", S, "A1")).toBe(false);
        expect(wb.defineName("Two words", S, "A1")).toBe(false);
    });

    it("resolves names, spills and circular references", () => {
        const wb = new EngineWorkbook({
            sheets: [{ name: S, cells: { A1: "=SEQUENCE(3)", C1: "=C2", C2: "=C1" } }],
            names: { Units: "A1:A3" },
        });
        expect(wb.resolveName("units")).toEqual({ sheet: S, range: "A1:A3" });
        expect(wb.spillSource(S, "A3")).toBe("A1");
        expect(wb.spillSource(S, "A1")).toBe("A1");
        expect(wb.spillSource(S, "B1")).toBe(null);
        expect(
            wb
                .circularCells()
                .map((c) => c.addr)
                .sort(),
        ).toEqual(["C1", "C2"]);
    });

    it("moves a block and repoints formulas", () => {
        const wb = new EngineWorkbook({
            sheets: [{ name: S, cells: { B2: "1", B3: "2", D1: "=SUM(B2:B3)" } }],
        });
        wb.moveRange(S, "B2:B3", S, "F2");
        expect(wb.getFormula(S, "D1")).toBe("=SUM(F2:F3)");
        expect(wb.getValue(S, "D1")).toBe(3);
        expect(wb.getInput(S, "B2")).toBe("");
    });

    it("holds values in manual calculation until recalculated", () => {
        const wb = new EngineWorkbook({ sheets: [{ name: S, cells: { A1: "1", A2: "=A1*2" } }] });
        wb.calculation.setMode("manual");
        wb.setInput(S, "A1", "5");
        expect(wb.getValue(S, "A2")).toBe(2);
        expect(wb.calculation.stale()).toBe(true);
        wb.calculation.recalculate();
        expect(wb.getValue(S, "A2")).toBe(10);
        expect(wb.calculation.mode()).toBe("manual");
    });

    it("repeats RAND for the same seed", () => {
        const make = () =>
            new EngineWorkbook({ sheets: [{ name: S, cells: { A1: "=RAND()" } }], seed: 7 });
        expect(make().getValue(S, "A1")).toBe(make().getValue(S, "A1"));
    });
});
