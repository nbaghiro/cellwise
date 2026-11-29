import { describe, expect, it, vi } from "vitest";
import {
    applyEdits,
    canInsertRef,
    cellError,
    columnIndex,
    columnName,
    currentRegion,
    cycleRef,
    dateSerial,
    edge,
    formatDate,
    formatValue,
    formulaRefs,
    History,
    lastUsed,
    MemoryWorkbook,
    parseA1,
    parseConstant,
    parseRange,
    parseTsv,
    rangeLabel,
    readState,
    refColourSlots,
    sheetPrefix,
    shiftFormula,
    tidyFormula,
    toTsv,
} from "./index";
import type { CellEdit } from "./index";

describe("addresses", () => {
    it("names columns past Z", () => {
        expect([0, 25, 26, 701, 702].map(columnName)).toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
        expect(["A", "Z", "AA", "ZZ", "AAA"].map(columnIndex)).toEqual([0, 25, 26, 701, 702]);
    });

    it("parses cells and ranges, with or without $", () => {
        expect(parseA1("$B$2")).toEqual({ row: 1, col: 1 });
        expect(parseA1("B0")).toBeNull();
        expect(parseA1("Units")).toBeNull();
        expect(parseRange("D5:B2")).toEqual({ top: 1, left: 1, bottom: 4, right: 3 });
        expect(rangeLabel({ top: 1, left: 1, bottom: 4, right: 3 })).toBe("B2:D5");
        expect(rangeLabel({ top: 6, left: 3, bottom: 6, right: 3 })).toBe("D7");
    });

    it("quotes sheet names that need it", () => {
        expect(sheetPrefix("Prices")).toBe("Prices!");
        expect(sheetPrefix("Q1 sales")).toBe("'Q1 sales'!");
    });
});

describe("display rules", () => {
    it("formats numbers by their number format", () => {
        expect(formatValue(1240, { number: "currency" })).toBe("$1,240.00");
        expect(formatValue(-5, { number: "currency" })).toBe("-$5.00");
        expect(formatValue(0.62, { number: "percent" })).toBe("62%");
        expect(formatValue(1234567, { number: "integer" })).toBe("1,234,567");
        expect(formatValue(46346, { number: "date" })).toBe("20 Nov 2026");
        expect(formatValue(1 / 3)).toBe("0.333333");
        expect(formatValue(54)).toBe("54");
    });

    it("shows errors, booleans and empty cells as Excel does", () => {
        expect(formatValue(cellError("#DIV/0!"))).toBe("#DIV/0!");
        expect(formatValue(true)).toBe("TRUE");
        expect(formatValue(null)).toBe("");
    });

    it("turns typed constants into values", () => {
        expect(parseConstant("42")).toBe(42);
        expect(parseConstant("-3.5")).toBe(-3.5);
        expect(parseConstant("$1,240.50")).toBe(1240.5);
        expect(parseConstant("12%")).toBeCloseTo(0.12);
        expect(parseConstant("'123")).toBe("123");
        expect(parseConstant("true")).toBe(true);
        expect(parseConstant("#n/a")).toEqual(cellError("#N/A"));
        expect(parseConstant("1,2")).toBe("1,2");
        expect(parseConstant("North")).toBe("North");
        expect(parseConstant("")).toBeNull();
    });

    it("counts dates the way Excel does", () => {
        expect(dateSerial(new Date(2026, 10, 20, 10))).toBe(46346);
        expect(formatDate(1)).toBe("1 Jan 1900");
        expect(formatDate(60)).toBe("29 Feb 1900");
        expect(formatDate(61)).toBe("1 Mar 1900");
    });
});

describe("time and custom formats", () => {
    it("shows times, durations past a day and custom codes", () => {
        expect(formatValue(0.39583333, { number: "time" })).toBe("9:30");
        expect(formatValue(1.59375, { number: "time" })).toBe("14:15");
        expect(formatValue(1.59375, { number: "duration" })).toBe("38:15");
        expect(formatValue(1234.5, { number: "number" })).toBe("1,234.50");
        expect(formatValue(0.125, { code: "0.0%" })).toBe("12.5%");
        expect(formatValue(1.59375, { code: "[h]:mm" })).toBe("38:15");
    });
});

describe("formula text", () => {
    it("finds references, skipping strings and function names", () => {
        const refs = formulaRefs("=SUM(B2:B5)+LOG10(4)&\"A1\"+Prices!C3+'Q1 sales'!$D$4");
        expect(refs.map((r) => r.text)).toEqual(["B2:B5", "Prices!C3", "'Q1 sales'!$D$4"]);
        expect(refs.map((r) => r.sheet)).toEqual([undefined, "Prices", "Q1 sales"]);
        expect(formulaRefs("B2")).toEqual([]);
    });

    it("gives each distinct reference its own colour slot", () => {
        const slots = refColourSlots("=B2+C3*$B$2+b2");
        expect([...slots.values()]).toEqual([0, 1]);
    });

    it("shifts relative references and keeps anchored ones", () => {
        expect(shiftFormula("=C2*D2", 3, 0)).toBe("=C5*D5");
        expect(shiftFormula("=E2*$G$1", 4, 0)).toBe("=E6*$G$1");
        expect(shiftFormula("=A1*2", 0, 3)).toBe("=D1*2");
        expect(shiftFormula("=$A1+A$1", 2, 2)).toBe("=$A3+C$1");
        expect(shiftFormula("=SUM(B2:B5)", 1, 1)).toBe("=SUM(C3:C6)");
        expect(shiftFormula("=Prices!B2*2", 1, 0)).toBe("=Prices!B3*2");
        expect(shiftFormula("=A1", -1, 0)).toBe("=#REF!");
        expect(shiftFormula("42", 3, 3)).toBe("42");
    });

    it("cycles the $ signs on the reference at the caret", () => {
        let state = { text: "=B2", caret: 3 };
        const seen: string[] = [];
        for (let i = 0; i < 4; i++) {
            state = cycleRef(state.text, state.caret);
            seen.push(state.text);
        }
        expect(seen).toEqual(["=$B$2", "=B$2", "=$B2", "=B2"]);
        expect(cycleRef("=A1+C3", 2).text).toBe("=$A$1+C3");
        expect(cycleRef("=1+2", 2).text).toBe("=1+2");
    });

    it("tidies a formula on commit", () => {
        expect(tidyFormula("=sum(b2:b5")).toBe("=SUM(B2:B5)");
        expect(tidyFormula('=upper("abc"')).toBe('=UPPER("abc")');
        expect(tidyFormula("=if(a1>0,round(a1,2")).toBe("=IF(A1>0,ROUND(A1,2))");
        expect(tidyFormula("hello")).toBe("hello");
    });

    it("knows where a pointed reference can go", () => {
        expect(canInsertRef("=", 1)).toBe(true);
        expect(canInsertRef("=B2+", 4)).toBe(true);
        expect(canInsertRef("=SUM(", 5)).toBe(true);
        expect(canInsertRef("=B2", 3)).toBe(false);
        expect(canInsertRef("abc", 3)).toBe(false);
    });
});

describe("navigation", () => {
    const filledCells = new Set(["0,0", "1,0", "2,0", "6,0", "1,1", "2,1"]);
    const filled = (r: number, c: number) => filledCells.has(`${String(r)},${String(c)}`);
    const bounds = { rows: 20, cols: 5 };

    it("jumps to the end of a block, the next block, then the edge", () => {
        let at = { row: 0, col: 0 };
        at = edge(filled, bounds, at, 1, 0);
        expect(at).toEqual({ row: 2, col: 0 });
        at = edge(filled, bounds, at, 1, 0);
        expect(at).toEqual({ row: 6, col: 0 });
        at = edge(filled, bounds, at, 1, 0);
        expect(at).toEqual({ row: 19, col: 0 });
        expect(edge(filled, bounds, at, 1, 0)).toEqual(at);
    });

    it("finds the current region and the last used cell", () => {
        expect(currentRegion(filled, bounds, { row: 1, col: 1 })).toEqual({
            top: 0,
            left: 0,
            bottom: 2,
            right: 1,
        });
        expect(lastUsed(["B3", "E2", "A10"])).toEqual({ row: 9, col: 4 });
    });

    it("reads and writes tab-separated text", () => {
        expect(parseTsv("Item\tQty\r\nPens\t40\n")).toEqual([
            ["Item", "Qty"],
            ["Pens", "40"],
        ]);
        expect(toTsv([["a", "b"], ["c"]])).toBe("a\tb\nc");
    });
});

describe("the in-memory workbook", () => {
    const book = () =>
        new MemoryWorkbook({
            sheets: [
                { name: "Sheet1", cells: { A1: "Units", A2: 12, A3: "=A2*2" } },
                { name: "Prices", cells: { B2: "4.5" }, formats: { B2: { number: "currency" } } },
            ],
            names: { Units: "A2:A3", Price: "Prices!B2" },
        });

    it("keeps inputs and values, with formulas stored as typed", () => {
        const wb = book();
        expect(wb.sheets()).toEqual(["Sheet1", "Prices"]);
        expect(wb.getValue("Sheet1", "A2")).toBe(12);
        expect(wb.getInput("Sheet1", "A3")).toBe("=A2*2");
        expect(wb.getFormula("Sheet1", "A3")).toBe("=A2*2");
        expect(wb.getValue("Sheet1", "A3")).toBeNull();
        expect(wb.getFormula("Sheet1", "A2")).toBeNull();
        expect(wb.display("Prices", "B2")).toBe("$4.50");
        expect([...wb.usedCells("Sheet1")].sort()).toEqual(["A1", "A2", "A3"]);
    });

    it("clears a cell written with an empty input", () => {
        const wb = book();
        wb.setInput("Sheet1", "A1", "");
        expect(wb.getInput("Sheet1", "A1")).toBe("");
        expect(wb.usedCells("Sheet1")).not.toContain("A1");
    });

    it("tells listeners what changed, once per batch", () => {
        const wb = book();
        const listener = vi.fn();
        const stop = wb.onChange(listener);
        wb.setInput("Sheet1", "B1", "x");
        expect(listener).toHaveBeenLastCalledWith({
            kind: "cells",
            cells: [{ sheet: "Sheet1", addr: "B1" }],
        });
        wb.batch(() => {
            wb.setInput("Sheet1", "C1", "1");
            wb.setFormat("Sheet1", "C1", { bold: true });
        });
        expect(listener).toHaveBeenCalledTimes(2);
        stop();
        wb.setInput("Sheet1", "D1", "1");
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it("resolves defined names on either sheet", () => {
        const wb = book();
        expect(wb.resolveName("units")).toEqual({ sheet: "Sheet1", range: "A2:A3" });
        expect(wb.resolveName("Price")).toEqual({ sheet: "Prices", range: "B2" });
        expect(wb.resolveName("Nothing")).toBeNull();
    });
});

describe("history", () => {
    const edit = (addr: string, before: string, after: string): CellEdit => ({
        sheet: "Sheet1",
        addr,
        before: { input: before, format: {} },
        after: { input: after, format: {} },
    });

    it("undoes and redoes steps through the port, and a new step clears redo", () => {
        const wb = new MemoryWorkbook({ sheets: [{ name: "Sheet1" }] });
        const history = new History();
        const step = [edit("A1", "", "1")];
        applyEdits(wb, step, "after");
        history.record(step);
        const undone = history.undo();
        expect(undone).toEqual(step);
        if (undone) applyEdits(wb, undone, "before");
        expect(readState(wb, "Sheet1", "A1").input).toBe("");
        const redone = history.redo();
        if (redone) applyEdits(wb, redone, "after");
        expect(wb.getInput("Sheet1", "A1")).toBe("1");
        history.undo();
        history.record([edit("B1", "", "x")]);
        expect(history.canRedo).toBe(false);
    });

    it("keeps the last 50 steps and ignores steps that change nothing", () => {
        const history = new History();
        history.record([edit("A1", "x", "x")]);
        expect(history.canUndo).toBe(false);
        for (let i = 1; i <= 52; i++) history.record([edit(`C${String(i)}`, "", String(i))]);
        let count = 0;
        while (history.undo()) count++;
        expect(count).toBe(50);
    });
});
