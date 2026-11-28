import { describe, expect, it } from "vitest";
import { numberToText, parseNumberText } from "./coerce";
import {
    cycleRef,
    editFormulaForStructure,
    formulaRefs,
    moveFormulaRefs,
    normalizeFormula,
    removeSheetFromFormula,
    renameSheetInFormula,
    shiftFormula,
} from "./formula-text";

describe("shiftFormula", () => {
    it("moves relative parts and keeps $ parts", () => {
        expect(shiftFormula("=A1+$B$2+B$3+$C4", 1, 1)).toBe("=B2+$B$2+C$3+$C5");
        expect(shiftFormula("=SUM(A1:A3)", 2, 0)).toBe("=SUM(A3:A5)");
        expect(shiftFormula("=Prices!B2*2", 3, 0)).toBe("=Prices!B5*2");
        expect(shiftFormula("=SUM(A2#)", 0, 1)).toBe("=SUM(B2#)");
        expect(shiftFormula('="A1"&A1', 1, 0)).toBe('="A1"&A2');
        expect(shiftFormula("=SUM(A1:C1 B1:B3,(A1,C3))", 1, 0)).toBe("=SUM(A2:C2 B2:B4,(A2,C4))");
    });

    it("turns a reference pushed off the sheet into #REF!", () => {
        expect(shiftFormula("=A1", -1, 0)).toBe("=#REF!");
    });
});

describe("cycleRef", () => {
    it("cycles through the four forms", () => {
        let s = { text: "=B2", caret: 3 };
        const seen: string[] = [];
        for (let i = 0; i < 4; i++) {
            s = cycleRef(s.text, s.caret);
            seen.push(s.text);
        }
        expect(seen).toEqual(["=$B$2", "=B$2", "=$B2", "=B2"]);
    });

    it("acts on the reference at the caret", () => {
        expect(cycleRef("=A1+C3", 2).text).toBe("=$A$1+C3");
        expect(cycleRef("=A1+C3", 6).text).toBe("=A1+$C$3");
    });
});

describe("normalizeFormula", () => {
    it("upper-cases functions and references and closes brackets", () => {
        expect(normalizeFormula("=sum(b2:b5")).toBe("=SUM(B2:B5)");
        expect(normalizeFormula('=if(a1>1,"yes","no")')).toBe('=IF(A1>1,"yes","no")');
        expect(normalizeFormula("=rate*2")).toBe("=rate*2");
    });
});

describe("renameSheetInFormula", () => {
    it("rewrites and quotes", () => {
        expect(renameSheetInFormula("=Data!A1+data!B2+Other!C3", "Data", "Raw data")).toBe(
            "='Raw data'!A1+'Raw data'!B2+Other!C3",
        );
    });
});

describe("formulaRefs", () => {
    it("lists references with positions", () => {
        const refs = formulaRefs("=SUM(B2:B5)+Prices!C1");
        expect(refs.map((r) => [r.text, r.start, r.end, r.sheet])).toEqual([
            ["B2:B5", 5, 10, null],
            ["Prices!C1", 12, 21, "Prices"],
        ]);
    });
});

describe("number text", () => {
    it.each([
        [0.1 + 0.2, "0.3"],
        [1 / 3, "0.333333333333333"],
        [1e20, "1E+20"],
        [123456789012345, "123456789012345"],
        [1234567890123456, "1.23456789012346E+15"],
        [-2.5, "-2.5"],
        [1e-10, "1E-10"],
    ])("%s reads as %s", (n, s) => {
        expect(numberToText(n)).toBe(s);
    });

    it.each([
        ["1,234", 1234],
        ["(5)", -5],
        ["-$3.50", -3.5],
        ["12%", 0.12],
        ["1e3", 1000],
        [" 7 ", 7],
        ["abc", null],
        ["1,23", null],
    ])("parses %s", (s, n) => {
        expect(parseNumberText(s)).toBe(n);
    });
});

describe("editFormulaForStructure", () => {
    const rows = (at: number, count: number, insert: boolean) =>
        ({ sheet: "Sheet1", axis: "rows", at, count, insert }) as const;

    it("shifts, widens, shrinks and breaks references", () => {
        expect(editFormulaForStructure("=A5+SUM(A1:A5)", rows(2, 2, true), "Sheet1")).toBe(
            "=A7+SUM(A1:A7)",
        );
        expect(editFormulaForStructure("=A5+SUM(A1:A5)", rows(4, 1, false), "Sheet1")).toBe(
            "=#REF!+SUM(A1:A4)",
        );
        expect(editFormulaForStructure("=SUM(A2:A3)", rows(0, 4, false), "Sheet1")).toBe(
            "=SUM(#REF!)",
        );
    });

    it("only touches references to the edited sheet", () => {
        expect(editFormulaForStructure("=A5+Data!A5", rows(0, 1, false), "Sheet1")).toBe(
            "=A4+Data!A5",
        );
        expect(editFormulaForStructure("=A5+Sheet1!A5", rows(0, 1, false), "Data")).toBe(
            "=A5+Sheet1!A4",
        );
        expect(editFormulaForStructure('=INDIRECT("A5")', rows(0, 1, false), "Sheet1")).toBe(
            '=INDIRECT("A5")',
        );
    });
});

describe("moveFormulaRefs", () => {
    const move = { sheet: "Sheet1", r1: 1, c1: 1, r2: 3, c2: 1, dr: 0, dc: 4 };

    it("moves references inside the block and breaks ones onto overwritten cells", () => {
        expect(moveFormulaRefs("=SUM(B2:B4)+B3+F2+B1", move, "Sheet1")).toBe(
            "=SUM(F2:F4)+F3+#REF!+B1",
        );
        expect(moveFormulaRefs("=SUM(B1:B4)", move, "Sheet1")).toBe("=SUM(B1:B4)");
    });
});

describe("removeSheetFromFormula", () => {
    const order = ["Summary", "Jan", "Feb", "Mar", "Q1 Data"];
    it.each([
        ["=SUM(Jan:Mar!B2)", "Mar", "=SUM(Jan:Feb!B2)"],
        ["=SUM(Jan:Mar!B2)", "Jan", "=SUM(Feb:Mar!B2)"],
        ["=SUM(Mar:Jan!B2)", "Mar", "=SUM(Feb:Jan!B2)"],
        ["=SUM(Jan:Mar!B2)", "Feb", "=SUM(Jan:Mar!B2)"],
        ["=SUM(Jan:Feb!B2)", "Feb", "=SUM(Jan!B2)"],
        ["=SUM('Mar:Q1 Data'!B2)", "Mar", "=SUM('Q1 Data'!B2)"],
        ["=SUM('Feb:Q1 Data'!B2)", "Q1 Data", "=SUM(Feb:Mar!B2)"],
        ["=Mar!B2+Jan!B2", "Mar", "=Mar!B2+Jan!B2"],
    ])("%s without %s is %s", (text, removed, out) => {
        expect(removeSheetFromFormula(text, removed, order)).toBe(out);
    });
});
