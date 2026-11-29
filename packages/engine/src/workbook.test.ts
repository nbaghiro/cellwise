import { describe, expect, it, vi } from "vitest";
import { ERR } from "./values";
import { Workbook } from "./workbook";

const S = "Sheet1";

describe("recalculation", () => {
    it("updates dependents when an input changes", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 2, A2: "=A1*10", A3: "=A2+1", B1: "=SUM(A1:A3)" });
        expect(wb.getValue(S, "B1")).toBe(43);
        wb.setInput(S, "A1", 3);
        expect(wb.getValue(S, "A3")).toBe(31);
        expect(wb.getValue(S, "B1")).toBe(64);
    });

    it("recalculates a long chain without overflowing the stack", () => {
        const wb = new Workbook();
        const cells: Record<string, string | number> = { A1: 1 };
        for (let r = 2; r <= 5000; r++) cells[`A${r}`] = `=A${r - 1}+1`;
        wb.setInputs(S, cells);
        expect(wb.getValue(S, "A5000")).toBe(5000);
        wb.setInput(S, "A1", 10);
        expect(wb.getValue(S, "A5000")).toBe(5009);
    });

    it("tidies a formula on entry", () => {
        const wb = new Workbook();
        wb.setInputs(S, { B2: 1, B3: 2, A1: "=sum(b2:b5" });
        expect(wb.getFormula(S, "A1")).toBe("=SUM(B2:B5)");
        expect(wb.getValue(S, "A1")).toBe(3);
    });

    it("tells listeners which cells changed", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, A2: "=A1+1", A3: 5 });
        const seen = vi.fn();
        const stop = wb.onChange(seen);
        wb.setInput(S, "A1", 2);
        const cells = (seen.mock.calls[0]?.[0] as { cells: { address: string }[] }).cells.map(
            (c) => c.address,
        );
        expect(cells.sort()).toEqual(["A1", "A2"]);
        stop();
        wb.setInput(S, "A1", 3);
        expect(seen).toHaveBeenCalledTimes(1);
    });

    it("shows 0 in cells on a circular reference and names them", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: "=B1+1", B1: "=A1+1", C1: "=C1" });
        expect(wb.getValue(S, "A1")).toBe(0);
        expect(wb.getValue(S, "B1")).toBe(0);
        expect(wb.getValue(S, "C1")).toBe(0);
        expect(
            wb
                .circularReferences()
                .map((c) => c.address)
                .sort(),
        ).toEqual(["A1", "B1", "C1"]);
        wb.setInput(S, "B1", 5);
        expect(wb.getValue(S, "A1")).toBe(6);
        expect(wb.circularReferences().map((c) => c.address)).toEqual(["C1"]);
    });

    it("keeps old values in manual calculation until F9", () => {
        const wb = new Workbook({ calculation: "manual" });
        wb.setInputs(S, { A1: 1, A2: "=A1*2" });
        expect(wb.getValue(S, "A2")).toBe(2);
        wb.setInput(S, "A1", 5);
        expect(wb.getValue(S, "A2")).toBe(2);
        expect(wb.needsCalculation()).toBe(true);
        wb.calculate();
        expect(wb.getValue(S, "A2")).toBe(10);
        expect(wb.needsCalculation()).toBe(false);
    });

    it("repeats random numbers for the same seed and draws new ones on F9", () => {
        const make = () => {
            const wb = new Workbook({ seed: 7 });
            wb.setInputs(S, { A1: "=RAND()", A2: "=RANDBETWEEN(1,100)" });
            return wb;
        };
        const a = make();
        const b = make();
        expect(a.getValue(S, "A1")).toBe(b.getValue(S, "A1"));
        expect(a.getValue(S, "A2")).toBe(b.getValue(S, "A2"));
        const before = a.getValue(S, "A1");
        expect(a.getValue(S, "A1")).toBe(before);
        a.calculate();
        expect(a.getValue(S, "A1")).not.toBe(before);
    });

    it("uses the given clock for TODAY and NOW", () => {
        const wb = new Workbook({ now: 46350.5 });
        wb.setInputs(S, { A1: "=TODAY()", A2: "=NOW()" });
        expect(wb.getValue(S, "A1")).toBe(46350);
        expect(wb.getValue(S, "A2")).toBe(46350.5);
    });

    it("sums a whole column", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, A2: 2, A5: 3, B1: "=SUM(A:A)" });
        expect(wb.getValue(S, "B1")).toBe(6);
        wb.setInput(S, "A100", 4);
        expect(wb.getValue(S, "B1")).toBe(10);
    });

    it("reports a parse error and shows #NAME?", () => {
        const wb = new Workbook();
        wb.setInput(S, "A1", "=1+*2");
        expect(wb.getValue(S, "A1")).toBe(ERR.NAME);
        expect(wb.getCell(S, "A1").parseError).not.toBeNull();
    });
});

describe("typed input", () => {
    it.each([
        ["42", 42, null],
        ["1,234.5", 1234.5, null],
        ["50%", 0.5, "percent"],
        ["$1,240.00", 1240, "currency"],
        ["2026-11-20", 46346, "date"],
        ["11/20/2026", 46346, "date"],
        ["14:30", 14.5 / 24, "time"],
        ["TRUE", true, null],
        ["hello", "hello", null],
    ])("reads %s", (raw, value, format) => {
        const wb = new Workbook();
        wb.setInput(S, "A1", raw);
        expect(wb.getValue(S, "A1")).toBe(value);
        expect(wb.getCell(S, "A1").autoFormat).toBe(format);
    });

    it("reads error literals", () => {
        const wb = new Workbook();
        wb.setInput(S, "A1", "#N/A");
        expect(wb.getValue(S, "A1")).toBe(ERR.NA);
    });
});

describe("numbers stored as text", () => {
    const wb = new Workbook();
    wb.setInputs(S, {
        A1: "'42",
        A2: 8,
        B1: "=SUM(A1:A2)",
        B2: "=A1+1",
        B3: "=VALUE(A1)",
        B4: "=ISTEXT(A1)",
        B5: "=COUNT(A1:A2)",
        B6: "=COUNTA(A1:A2)",
        B7: "=A1=42",
        B8: "=SUM(A1,A2)",
    });
    it("keeps the apostrophe value as text and marks it", () => {
        expect(wb.getValue(S, "A1")).toBe("42");
        expect(wb.getCell(S, "A1").storedAsText).toBe(true);
        expect(wb.getCell(S, "A2").storedAsText).toBe(false);
        expect(wb.getInput(S, "A1")).toBe("'42");
    });
    it("is skipped by SUM and COUNT but coerced by arithmetic", () => {
        expect(wb.getValue(S, "B1")).toBe(8);
        expect(wb.getValue(S, "B2")).toBe(43);
        expect(wb.getValue(S, "B3")).toBe(42);
        expect(wb.getValue(S, "B4")).toBe(true);
        expect(wb.getValue(S, "B5")).toBe(1);
        expect(wb.getValue(S, "B6")).toBe(2);
        expect(wb.getValue(S, "B7")).toBe(false);
        expect(wb.getValue(S, "B8")).toBe(8);
    });
});

describe("spill", () => {
    it("fills the range and marks it", () => {
        const wb = new Workbook();
        wb.setInput(S, "A2", "=SEQUENCE(5)");
        expect(wb.getRange(S, "A2:A6")).toEqual([[1], [2], [3], [4], [5]]);
        expect(wb.getCell(S, "A2").spillRange).toBe("A2:A6");
        expect(wb.getCell(S, "A4").spillAnchor).toBe("A2");
        expect(wb.getCell(S, "A4").formula).toBeNull();
        expect(wb.getFormula(S, "A2")).toBe("=SEQUENCE(5)");
    });

    it("shows #SPILL! when blocked, and spills again once cleared", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A4: "x", A2: "=SEQUENCE(5)" });
        expect(wb.getValue(S, "A2")).toBe(ERR.SPILL);
        expect(wb.getValue(S, "A3")).toBeNull();
        wb.setInput(S, "A4", null);
        expect(wb.getValue(S, "A2")).toBe(1);
        expect(wb.getValue(S, "A4")).toBe(3);
    });

    it("blocks when a value is typed into the spill", () => {
        const wb = new Workbook();
        wb.setInput(S, "A2", "=SEQUENCE(5)");
        wb.setInput(S, "A5", 99);
        expect(wb.getValue(S, "A2")).toBe(ERR.SPILL);
        expect(wb.getValue(S, "A5")).toBe(99);
    });

    it("follows the spill with A2#", () => {
        const wb = new Workbook();
        wb.setInputs(S, { C1: 3, A2: "=SEQUENCE(C1)", B1: "=SUM(A2#)", B2: "=ROWS(A2#)" });
        expect(wb.getValue(S, "B1")).toBe(6);
        wb.setInput(S, "C1", 5);
        expect(wb.getValue(S, "B1")).toBe(15);
        expect(wb.getValue(S, "B2")).toBe(5);
        wb.setInput(S, "C1", 2);
        expect(wb.getValue(S, "B1")).toBe(3);
        expect(wb.getValue(S, "A4")).toBeNull();
    });

    it("updates readers of single spilled cells", () => {
        const wb = new Workbook();
        wb.setInputs(S, { C1: 3, A1: "=SEQUENCE(C1)", B1: "=A3*10" });
        expect(wb.getValue(S, "B1")).toBe(30);
        wb.setInput(S, "C1", 2);
        expect(wb.getValue(S, "B1")).toBe(0);
        wb.setInput(S, "C1", 4);
        expect(wb.getValue(S, "B1")).toBe(30);
    });

    it("makes A2# a #REF! when A2 holds no array", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A2: 5, B1: "=SUM(A2#)" });
        expect(wb.getValue(S, "B1")).toBe(ERR.REF);
    });

    it("spills a plain range reference", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, A2: 2, C1: "=A1:A3" });
        expect(wb.getRange(S, "C1:C3")).toEqual([[1], [2], [0]]);
    });

    it("lets the first of two overlapping spills win", () => {
        const wb = new Workbook();
        wb.setInput(S, "A1", "=SEQUENCE(3)");
        wb.setInput(S, "B1", "=SEQUENCE(1,2)");
        expect(wb.getValue(S, "B1")).toBe(1);
        wb.setInput(S, "A3", "=SEQUENCE(1,2)");
        expect(wb.getValue(S, "A1")).toBe(ERR.SPILL);
        expect(wb.getValue(S, "B3")).toBe(2);
    });
});

describe("sheets", () => {
    it("reads other sheets and follows their changes", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Prices"] });
        wb.setInput("Prices", "B2", 4);
        wb.setInput(S, "A1", "=Prices!B2*2");
        expect(wb.getValue(S, "A1")).toBe(8);
        wb.setInput("Prices", "B2", 5);
        expect(wb.getValue(S, "A1")).toBe(10);
    });

    it("shows #REF! for a missing sheet until it exists", () => {
        const wb = new Workbook();
        wb.setInput(S, "A1", "=Costs!A1+1");
        expect(wb.getValue(S, "A1")).toBe(ERR.REF);
        wb.addSheet("Costs");
        wb.setInput("Costs", "A1", 9);
        expect(wb.getValue(S, "A1")).toBe(10);
        wb.removeSheet("Costs");
        expect(wb.getValue(S, "A1")).toBe(ERR.REF);
    });

    it("quotes sheet names with spaces", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Q1 Sales"] });
        wb.setInput("Q1 Sales", "A1", 3);
        wb.setInput(S, "A1", "='Q1 Sales'!A1+1");
        expect(wb.getValue(S, "A1")).toBe(4);
    });

    it("rewrites formulas when a sheet is renamed", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Data"] });
        wb.setInput("Data", "A1", 2);
        wb.setInput(S, "A1", "=Data!A1*3");
        wb.renameSheet("Data", "Raw data");
        expect(wb.getFormula(S, "A1")).toBe("='Raw data'!A1*3");
        expect(wb.getValue(S, "A1")).toBe(6);
    });

    it("totals the same cell across sheets with a 3-D reference", () => {
        const wb = new Workbook({ sheets: ["Summary", "Jan", "Feb", "Mar"] });
        wb.setInput("Jan", "B2", 10);
        wb.setInput("Feb", "B2", 20);
        wb.setInput("Mar", "B2", 30);
        wb.setInput("Summary", "A1", "=SUM(Jan:Mar!B2)");
        expect(wb.getValue("Summary", "A1")).toBe(60);
        wb.setInput("Feb", "B2", 25);
        expect(wb.getValue("Summary", "A1")).toBe(65);
    });

    it("shrinks a 3-D reference when one of its end sheets is deleted", () => {
        const wb = new Workbook({ sheets: ["Summary", "Jan", "Feb", "Mar", "Apr"] });
        wb.setInput("Jan", "B2", 10);
        wb.setInput("Feb", "B2", 20);
        wb.setInput("Mar", "B2", 30);
        wb.setInput("Apr", "B2", 40);
        wb.defineName("FirstQuarter", "=Jan:Mar!$B$2");
        wb.setInputs("Summary", {
            A1: "=SUM(Jan:Mar!B2)",
            A2: "=SUM(Feb:Apr!B2)",
            A3: "=SUM(FirstQuarter)",
        });
        wb.removeSheet("Mar");
        expect(wb.getFormula("Summary", "A1")).toBe("=SUM(Jan:Feb!B2)");
        expect(wb.getFormula("Summary", "A2")).toBe("=SUM(Feb:Apr!B2)");
        expect(wb.listNames()[0]?.refersTo).toBe("=Jan:Feb!$B$2");
        expect(wb.getValue("Summary", "A1")).toBe(30);
        expect(wb.getValue("Summary", "A2")).toBe(60);
        expect(wb.getValue("Summary", "A3")).toBe(30);
        wb.removeSheet("Jan");
        expect(wb.getFormula("Summary", "A1")).toBe("=SUM(Feb!B2)");
        expect(wb.getValue("Summary", "A1")).toBe(20);
    });

    it("looks up across sheets", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Parts"] });
        wb.setInputs("Parts", { A1: "P1", B1: 2.5, A2: "P2", B2: 4 });
        wb.setInput(S, "A1", '=XLOOKUP("P2",Parts!A1:A2,Parts!B1:B2)');
        expect(wb.getValue(S, "A1")).toBe(4);
    });
});

describe("names", () => {
    it("evaluates workbook names and follows their cells", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Inputs"] });
        wb.setInput("Inputs", "B2", 0.1);
        wb.defineName("TaxRate", "=Inputs!$B$2");
        wb.setInputs(S, { A1: 200, A2: "=A1*TaxRate" });
        expect(wb.getValue(S, "A2")).toBe(20);
        wb.setInput("Inputs", "B2", 0.2);
        expect(wb.getValue(S, "A2")).toBe(40);
        expect(wb.listNames()).toEqual([
            { name: "TaxRate", refersTo: "=Inputs!$B$2", scope: null },
        ]);
    });

    it("names ranges and constants", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, A2: 2, A3: 3 });
        wb.defineName("Sales", "=Sheet1!$A$1:$A$3");
        wb.defineName("Bonus", "=5");
        wb.setInput(S, "B1", "=SUM(Sales)+Bonus");
        expect(wb.getValue(S, "B1")).toBe(11);
        wb.setInput(S, "A2", 12);
        expect(wb.getValue(S, "B1")).toBe(21);
    });

    it("shows #NAME? for unknown names and resolves names defined later", () => {
        const wb = new Workbook();
        wb.setInput(S, "A1", "=Rate*2");
        expect(wb.getValue(S, "A1")).toBe(ERR.NAME);
        wb.defineName("Rate", "=3");
        expect(wb.getValue(S, "A1")).toBe(6);
    });

    it("prefers a sheet-scoped name on its sheet", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Sheet2"] });
        wb.defineName("Limit", "=10");
        wb.defineName("Limit", "=20", "Sheet2");
        wb.setInput("Sheet1", "A1", "=Limit");
        wb.setInput("Sheet2", "A1", "=Limit");
        expect(wb.getValue("Sheet1", "A1")).toBe(10);
        expect(wb.getValue("Sheet2", "A1")).toBe(20);
    });

    it("reaches a sheet-scoped name from another sheet through its sheet", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Sheet2", "Q1 Data"] });
        wb.defineName("Rate", "=0.1");
        wb.defineName("Rate", "=Sheet2!$A$1", "Sheet2");
        wb.defineName("Cap", "=9", "Q1 Data");
        wb.setInput("Sheet2", "A1", 0.5);
        wb.setInputs("Sheet1", {
            A1: "=Sheet2!Rate",
            A2: "=Rate",
            A3: "='Q1 Data'!Cap*2",
            A4: "=Sheet1!Rate",
            A5: "=Sheet2!Nope",
            A6: "=Gone!Rate",
        });
        expect(wb.getValue("Sheet1", "A1")).toBe(0.5);
        expect(wb.getValue("Sheet1", "A2")).toBe(0.1);
        expect(wb.getValue("Sheet1", "A3")).toBe(18);
        expect(wb.getValue("Sheet1", "A4")).toBe(0.1);
        expect(wb.getValue("Sheet1", "A5")).toBe(ERR.NAME);
        expect(wb.getValue("Sheet1", "A6")).toBe(ERR.REF);
        wb.setInput("Sheet2", "A1", 0.25);
        expect(wb.getValue("Sheet1", "A1")).toBe(0.25);
        wb.renameSheet("Sheet2", "Rates");
        expect(wb.getFormula("Sheet1", "A1")).toBe("=Rates!Rate");
        expect(wb.getValue("Sheet1", "A1")).toBe(0.25);
    });

    it("calls a LAMBDA saved as a name", () => {
        const wb = new Workbook();
        wb.defineName("DOUBLE", "=LAMBDA(x,x*2)");
        wb.setInput(S, "A1", "=DOUBLE(21)");
        expect(wb.getValue(S, "A1")).toBe(42);
    });

    it("rejects names that look like cells", () => {
        const wb = new Workbook();
        expect(() => {
            wb.defineName("A1", "=1");
        }).toThrow();
        expect(() => {
            wb.defineName("TAX2025", "=1");
        }).toThrow();
    });
});

describe("tables", () => {
    const make = () => {
        const wb = new Workbook();
        wb.setInputs(S, {
            A1: "Item",
            B1: "Price",
            C1: "Qty",
            D1: "Total",
            A2: "Pen",
            B2: 2,
            C2: 10,
            A3: "Pad",
            B3: 5,
            C3: 3,
        });
        wb.addTable("Table1", S, "A1:D3");
        wb.setInputs(S, {
            D2: "=[@Price]*[@Qty]",
            D3: "=[@Price]*[@Qty]",
            F1: "=SUM(Table1[Total])",
        });
        return wb;
    };

    it("resolves this-row and column references", () => {
        const wb = make();
        expect(wb.getValue(S, "D2")).toBe(20);
        expect(wb.getValue(S, "D3")).toBe(15);
        expect(wb.getValue(S, "F1")).toBe(35);
    });

    it("follows the table when it grows", () => {
        const wb = make();
        wb.setInputs(S, { A4: "Ink", B4: 4, C4: 2, D4: "=[@Price]*[@Qty]" });
        wb.resizeTable("Table1", "A1:D4");
        expect(wb.getValue(S, "F1")).toBe(43);
    });

    it("reads the special items", () => {
        const wb = make();
        wb.setInputs(S, {
            G1: "=ROWS(Table1[#All])",
            G2: "=COUNTA(Table1[#Headers])",
            G3: "=ROWS(Table1)",
            G4: "=SUM(Table1[[Price]:[Qty]])",
            G5: "=Table1[Nope]",
        });
        expect(wb.getValue(S, "G1")).toBe(3);
        expect(wb.getValue(S, "G2")).toBe(4);
        expect(wb.getValue(S, "G3")).toBe(2);
        expect(wb.getValue(S, "G4")).toBe(20);
        expect(wb.getValue(S, "G5")).toBe(ERR.REF);
    });
});

describe("inserting and deleting rows and columns", () => {
    it("moves cells and rewrites references, keeping $ flags", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, A2: 2, A3: 3, B5: "=$A$3+A2", C5: "=SUM(A:A)" });
        wb.insertRows(S, 2, 2);
        expect(wb.getValue(S, "A4")).toBe(2);
        expect(wb.getFormula(S, "B7")).toBe("=$A$5+A4");
        expect(wb.getValue(S, "B7")).toBe(5);
        expect(wb.getFormula(S, "C7")).toBe("=SUM(A:A)");
        wb.deleteRows(S, 2, 2);
        expect(wb.getFormula(S, "B5")).toBe("=$A$3+A2");
        expect(wb.getValue(S, "B5")).toBe(5);
    });

    it("leaves a range alone when rows go in right after it", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, A2: 2, B1: "=SUM(A1:A2)" });
        wb.insertRows(S, 3);
        expect(wb.getFormula(S, "B1")).toBe("=SUM(A1:A2)");
        wb.insertRows(S, 1);
        expect(wb.getFormula(S, "B2")).toBe("=SUM(A2:A3)");
    });

    it("inserts and deletes columns", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 4, B1: 5, C1: 6, A3: "=SUM(A1:C1)", B3: "=C1*2", D3: "=SUM(2:2)" });
        wb.insertColumns(S, 2);
        expect(wb.getFormula(S, "A3")).toBe("=SUM(A1:D1)");
        expect(wb.getFormula(S, "C3")).toBe("=D1*2");
        expect(wb.getFormula(S, "E3")).toBe("=SUM(2:2)");
        wb.deleteColumns(S, 4);
        expect(wb.getValue(S, "C3")).toBe(ERR.REF);
        expect(wb.getValue(S, "A3")).toBe(9);
    });

    it("rewrites references from other sheets and leaves other sheets' cells in place", () => {
        const wb = new Workbook({ sheets: ["Data", "Report"] });
        wb.setInputs("Data", { A1: 10, A2: 20 });
        wb.setInputs("Report", { A1: 1, B1: "=Data!A2", B2: "=A1" });
        wb.deleteRows("Data", 1);
        expect(wb.getFormula("Report", "B1")).toBe("=Data!A1");
        expect(wb.getValue("Report", "B1")).toBe(20);
        expect(wb.getFormula("Report", "B2")).toBe("=A1");
        expect(wb.getValue("Report", "A1")).toBe(1);
    });

    it("adjusts names, tables and hidden rows", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: "Item", B1: "Qty", A2: "Pens", B2: 3, A3: "Ink", B3: 4 });
        wb.defineName("Qty", "=Sheet1!$B$2:$B$3");
        wb.addTable("Orders", S, "A1:B3");
        wb.setRowHidden(S, 3, true);
        wb.setInputs(S, { D1: "=SUM(Qty)", D2: "=SUM(Orders[Qty])", D3: "=SUBTOTAL(109,B2:B3)" });
        wb.insertRows(S, 3);
        wb.setInput(S, "B3", 10);
        expect(wb.listNames()[0]?.refersTo).toBe("=Sheet1!$B$2:$B$4");
        expect(wb.tables()[0]?.range).toBe("A1:B4");
        expect(wb.getValue(S, "D1")).toBe(17);
        expect(wb.getValue(S, "D2")).toBe(17);
        expect(wb.getValue(S, "D4")).toBe(13);
    });

    it("drops a table whose rows are all deleted", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: "Item", A2: "Pens" });
        wb.addTable("T", S, "A1:A2");
        wb.deleteRows(S, 1, 2);
        expect(wb.tables()).toEqual([]);
    });

    it("spills again from the moved anchor", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: "=SEQUENCE(3)", C1: "=SUM(A1#)" });
        wb.insertRows(S, 1);
        expect(wb.getRange(S, "A2:A4")).toEqual([[1], [2], [3]]);
        expect(wb.getValue(S, "A1")).toBe(null);
        expect(wb.getFormula(S, "C2")).toBe("=SUM(A2#)");
        expect(wb.getValue(S, "C2")).toBe(6);
    });

    it("refuses an edit outside the sheet", () => {
        const wb = new Workbook();
        expect(() => {
            wb.deleteRows(S, 0);
        }).toThrow();
        expect(() => {
            wb.insertColumns(S, 1, 0);
        }).toThrow();
    });
});

describe("cut and paste", () => {
    it("moves values and formulas, and references follow them", () => {
        const wb = new Workbook();
        wb.setInputs(S, {
            B2: 1,
            B3: 2,
            B4: "=B2+B3",
            D1: "=SUM(B2:B4)",
            D2: "=B3*10",
            D3: "=SUM(B1:B4)",
        });
        wb.moveRange(S, "B2:B4", "F2");
        expect(wb.getValue(S, "B2")).toBe(null);
        expect(wb.getFormula(S, "F4")).toBe("=F2+F3");
        expect(wb.getFormula(S, "D1")).toBe("=SUM(F2:F4)");
        expect(wb.getFormula(S, "D2")).toBe("=F3*10");
        expect(wb.getFormula(S, "D3")).toBe("=SUM(B1:B4)");
        expect(wb.getValue(S, "D1")).toBe(6);
        wb.setInput(S, "F3", 5);
        expect(wb.getValue(S, "D2")).toBe(50);
    });

    it("turns references to overwritten cells into #REF!, and keeps $ flags", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 1, C1: 9, E1: "=C1", E2: "=$A$1*2" });
        wb.moveRange(S, "A1", "C1");
        expect(wb.getValue(S, "E1")).toBe(ERR.REF);
        expect(wb.getFormula(S, "E2")).toBe("=$C$1*2");
        expect(wb.getValue(S, "E2")).toBe(2);
    });

    it("updates a name over the moved cells", () => {
        const wb = new Workbook();
        wb.setInputs(S, { A1: 3, B1: "=Rate*2" });
        wb.defineName("Rate", "=Sheet1!$A$1");
        wb.moveRange(S, "A1", "A5");
        expect(wb.listNames()[0]?.refersTo).toBe("=Sheet1!$A$5");
        expect(wb.getValue(S, "B1")).toBe(6);
    });
});

describe("precedents and dependents", () => {
    it("lists what a formula names, keeping ranges whole and in order", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Prices"] });
        wb.setInputs(S, { A1: 1, B2: 2, C1: "=SUM(B2:B9)*A1+Prices!B2+A1+SUM(D:D)+SUM(3:3)" });
        expect(wb.precedents(S, "C1")).toEqual([
            { sheet: S, address: "B2:B9" },
            { sheet: S, address: "A1" },
            { sheet: "Prices", address: "B2" },
            { sheet: S, address: "D:D" },
            { sheet: S, address: "3:3" },
        ]);
        expect(wb.precedents(S, "A1")).toEqual([]);
        expect(wb.precedents(S, "Z99")).toEqual([]);
    });

    it("gives names, tables, spills and 3-D references as the ranges they cover", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Jan", "Feb"] });
        wb.setInputs(S, { A1: "Qty", A2: 1, A3: 2, E1: "=SEQUENCE(3)" });
        wb.defineName("Sales", "=Sheet1!$B$2:$B$5");
        wb.addTable("Orders", S, "A1:A3");
        wb.setInputs(S, {
            G1: "=SUM(Sales)",
            G2: "=SUM(Orders[Qty])",
            G3: "=SUM(E1#)",
            G4: "=SUM(Jan:Feb!B2)",
        });
        expect(wb.precedents(S, "G1")).toEqual([{ sheet: S, address: "B2:B5" }]);
        expect(wb.precedents(S, "G2")).toEqual([{ sheet: S, address: "A1:A3" }]);
        expect(wb.precedents(S, "G3")).toEqual([{ sheet: S, address: "E1:E3" }]);
        expect(wb.precedents(S, "G4")).toEqual([
            { sheet: "Jan", address: "B2" },
            { sheet: "Feb", address: "B2" },
        ]);
    });

    it("lists the formulas that name a cell directly", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Summary"] });
        wb.defineName("Rate", "=Sheet1!$B$1");
        wb.setInputs(S, {
            A1: 5,
            B1: 0.1,
            C1: "=A1*2",
            C2: "=SUM(A1:A9)",
            C3: "=C1+1",
            C4: "=A1*Rate",
            C5: "=SUM(1:1)",
        });
        wb.setInput("Summary", "A1", "=Sheet1!A1");
        expect(wb.dependents(S, "A1")).toEqual([
            { sheet: S, address: "C1" },
            { sheet: S, address: "C2" },
            { sheet: S, address: "C4" },
            { sheet: S, address: "C5" },
            { sheet: "Summary", address: "A1" },
        ]);
        expect(wb.dependents(S, "B1")).toEqual([
            { sheet: S, address: "C4" },
            { sheet: S, address: "C5" },
        ]);
        expect(wb.dependents(S, "C1")).toEqual([
            { sheet: S, address: "C3" },
            { sheet: S, address: "C5" },
        ]);
        wb.setInput(S, "C1", null);
        expect(wb.dependents(S, "A1").map((r) => r.address)).toEqual(["C2", "C4", "C5", "A1"]);
    });
});

describe("renaming a table", () => {
    it("rewrites the structured references that use it", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", {
            A1: "Qty",
            B1: "Price",
            A2: 2,
            B2: 5,
            A3: 3,
            B3: 4,
            D1: "=SUM(Table1[Qty])",
            D2: "=SUMPRODUCT(table1[Qty],Table1[Price])",
        });
        wb.addTable("Table1", "Sheet1", "A1:B3");
        wb.renameTable("Table1", "Orders");
        expect(wb.getFormula("Sheet1", "D1")).toBe("=SUM(Orders[Qty])");
        expect(wb.getFormula("Sheet1", "D2")).toBe("=SUMPRODUCT(Orders[Qty],Orders[Price])");
        expect(wb.getValue("Sheet1", "D2")).toBe(22);
        expect(() => {
            wb.renameTable("Orders", "A1");
        }).toThrow();
    });
});
