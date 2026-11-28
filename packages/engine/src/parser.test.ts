import { describe, expect, it } from "vitest";
import { parse, ParseError, tokenize } from "./parser";

const refs = (src: string) => tokenize(src).filter((t) => t.type === "ref");

describe("tokenize", () => {
    it("reads cell, range, column and row references", () => {
        expect(refs("A1+$B$2+C3:D4+E:E+3:5").map((t) => t.ref?.kind)).toEqual([
            "cell",
            "cell",
            "range",
            "cols",
            "rows",
        ]);
    });

    it("reads sheet prefixes, quoted names and 3-D spans", () => {
        const [a, b, c] = refs("Prices!B2+'My Sheet'!A1:A3+Jan:Mar!B2");
        expect(a?.ref?.sheet).toBe("Prices");
        expect(b?.ref?.sheet).toBe("My Sheet");
        expect(c?.ref?.sheet).toBe("Jan");
        expect(c?.ref?.sheetTo).toBe("Mar");
    });

    it("unescapes doubled quotes in sheet names", () => {
        expect(refs("'Bob''s'!A1")[0]?.ref?.sheet).toBe("Bob's");
    });

    it("marks spill references", () => {
        const [t] = refs("A2#");
        expect(t?.spill).toBe(true);
        expect(t?.text).toBe("A2#");
    });

    it("treats names that look like cells as functions when a bracket follows", () => {
        const toks = tokenize("LOG10(100)");
        expect(toks[0]?.type).toBe("name");
    });

    it("keeps positions for colouring references", () => {
        const [t] = refs("1+B2");
        expect([t?.start, t?.end]).toEqual([2, 4]);
    });

    it("reads structured references", () => {
        expect(tokenize("Table1[Price]")[0]?.type).toBe("struct");
        expect(tokenize("[@Qty]")[0]?.type).toBe("struct");
        expect(tokenize("Table1[[#Headers],[Price]]")[0]?.text).toBe("Table1[[#Headers],[Price]]");
    });
});

describe("parse", () => {
    it("binds negation tighter than powers, as Excel does", () => {
        expect(parse("-2^2")).toEqual({
            t: "bin",
            op: "^",
            l: { t: "un", op: "-", e: { t: "num", v: 2 } },
            r: { t: "num", v: 2 },
        });
    });

    it("evaluates powers left to right", () => {
        const ast = parse("2^3^2");
        expect(ast.t === "bin" && ast.l.t === "bin").toBe(true);
    });

    it("reads array constants", () => {
        expect(parse("{1,2;3,-4}")).toEqual({
            t: "array",
            rows: [
                [1, 2],
                [3, -4],
            ],
        });
    });

    it("reads omitted arguments", () => {
        const ast = parse("IF(A1,,1)");
        expect(ast.t === "call" && ast.args[1]).toEqual({ t: "missing" });
    });

    it("drops the _xlfn prefix files carry", () => {
        const ast = parse("_xlfn.XLOOKUP(1,A1:A2,B1:B2)");
        expect(ast.t === "call" && ast.name).toBe("XLOOKUP");
    });

    it("reads lambda calls", () => {
        expect(parse("LAMBDA(x,x+1)(2)").t).toBe("invoke");
    });

    it("reads a space between references as intersection", () => {
        const ast = parse("SUM(A1:C1 B1:B3)");
        expect(ast.t === "call" && ast.args[0]?.t).toBe("isect");
        expect(parse("A1 B1:B2 C1").t).toBe("isect");
        expect(parse("-A1:B2 B1").t).toBe("un");
        expect(parse("(A1:B2) (B1)").t).toBe("isect");
    });

    it("keeps spaces around operators, separators and parentheses insignificant", () => {
        expect(parse(" A1 + B1 ").t).toBe("bin");
        expect(parse("SUM( A1 , B1 )")).toEqual(parse("SUM(A1,B1)"));
        expect(parse('IF(A1, "a", B1 )')).toEqual(parse('IF(A1,"a",B1)'));
        expect(parse("SUM (A1)")).toEqual(parse("SUM(A1)"));
        expect(parse("{1, 2}")).toEqual(parse("{1,2}"));
    });

    it("reads a comma inside parentheses as union", () => {
        const ast = parse("SUM((A1,C3:D4),B1)");
        expect(ast.t === "call" && ast.args.length).toBe(2);
        expect(ast.t === "call" && ast.args[0]?.t === "union" && ast.args[0].items.length).toBe(2);
    });

    it("reads a name with a sheet", () => {
        expect(parse("Sheet2!Rate*2")).toEqual({
            t: "bin",
            op: "*",
            l: { t: "name", name: "RATE", sheet: "Sheet2" },
            r: { t: "num", v: 2 },
        });
        expect(parse("'Q1 Data'!Cap")).toEqual({ t: "name", name: "CAP", sheet: "Q1 Data" });
        expect(parse("Sheet2!A1").t).toBe("ref");
    });

    it("rejects broken formulas", () => {
        expect(() => parse("SUM(1,")).toThrow(ParseError);
        expect(() => parse("1+")).toThrow(ParseError);
        expect(() => parse('"open')).toThrow(ParseError);
        expect(() => parse("{1,2;3}")).toThrow(ParseError);
    });
});
