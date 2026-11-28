import { describe, expect, it } from "vitest";
import { numberToText, parseNumberText } from "./coerce";
import {
    cycleRef,
    formulaRefs,
    normalizeFormula,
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
