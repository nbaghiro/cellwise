import { describe, expect, it } from "vitest";
import { cases, runCase, setupFor, splitTarget } from "./index";
import type { Category, ConformanceCase, Runner, Value, WorkbookSetup } from "./index";

const ADDRESS = /^\$?[A-Z]{1,3}\$?\d{1,7}$/;
const CATEGORIES: Category[] = [
    "aggregates",
    "conditional-aggregates",
    "logical",
    "lookup",
    "text",
    "dates",
    "financial",
    "math",
    "dynamic-arrays",
    "let-lambda",
    "names",
    "sheets",
    "references",
    "errors",
    "coercion",
    "operators",
    "implicit-intersection",
];
// The build plan's launch function list, and the functions the launch units teach.
const LAUNCH_FUNCTIONS = [
    "SUMIFS",
    "COUNTIFS",
    "AVERAGEIFS",
    "MAXIFS",
    "MINIFS",
    "SUMIF",
    "COUNTIF",
    "AVERAGEIF",
    "SUMPRODUCT",
    "IF",
    "IFS",
    "IFERROR",
    "IFNA",
    "SWITCH",
    "AND",
    "OR",
    "NOT",
    "XLOOKUP",
    "VLOOKUP",
    "HLOOKUP",
    "INDEX",
    "MATCH",
    "XMATCH",
    "LEFT",
    "RIGHT",
    "MID",
    "LEN",
    "TRIM",
    "UPPER",
    "LOWER",
    "PROPER",
    "TEXT",
    "TEXTJOIN",
    "CONCAT",
    "SUBSTITUTE",
    "FIND",
    "SEARCH",
    "VALUE",
    "TEXTBEFORE",
    "TEXTAFTER",
    "TEXTSPLIT",
    "DATE",
    "TODAY",
    "NOW",
    "EOMONTH",
    "EDATE",
    "NETWORKDAYS",
    "WORKDAY",
    "WEEKDAY",
    "WEEKNUM",
    "YEAR",
    "MONTH",
    "DAY",
    "DATEDIF",
    "PMT",
    "FV",
    "PV",
    "RATE",
    "NPER",
    "NPV",
    "IRR",
    "ROUND",
    "ROUNDUP",
    "ROUNDDOWN",
    "MROUND",
    "INT",
    "FILTER",
    "SORT",
    "SORTBY",
    "UNIQUE",
    "SEQUENCE",
    "VSTACK",
    "HSTACK",
    "TAKE",
    "DROP",
    "CHOOSECOLS",
    "TOCOL",
    "WRAPROWS",
    "GROUPBY",
    "LET",
    "LAMBDA",
    "MAP",
    "REDUCE",
    "SCAN",
    "BYROW",
    "BYCOL",
    "MAKEARRAY",
    "SUM",
    "AVERAGE",
    "COUNT",
    "COUNTA",
    "COUNTBLANK",
    "MIN",
    "MAX",
    "LARGE",
    "SMALL",
    "SUBTOTAL",
    "AGGREGATE",
];

const formulasOf = (item: ConformanceCase): string[] => [
    ...(item.formula === undefined ? [] : [item.formula]),
    ...item.setup.sheets.flatMap((sheet) =>
        Object.values(sheet.cells).filter((input) => typeof input === "string"),
    ),
];

describe("the conformance tables", () => {
    it("have at least 400 cases with unique ids", () => {
        expect(cases.length).toBeGreaterThanOrEqual(400);
        const ids = cases.map((item) => item.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("cover every category", () => {
        const seen = new Set(cases.map((item) => item.category));
        expect(CATEGORIES.filter((category) => !seen.has(category))).toEqual([]);
    });

    it("use every launch function at least once", () => {
        const text = cases.flatMap(formulasOf).join(" ").toUpperCase();
        const missing = LAUNCH_FUNCTIONS.filter((name) => !new RegExp(`\\b${name}\\(`).test(text));
        expect(missing).toEqual([]);
    });

    it.each(cases.map((item) => [item.id, item] as const))("%s is well formed", (_id, item) => {
        const sheets = new Set(item.setup.sheets.map((sheet) => sheet.name));
        expect(item.setup.sheets.length).toBeGreaterThan(0);
        const { sheet, address } = splitTarget(item.target);
        expect(address).toMatch(ADDRESS);
        if (sheet !== undefined) expect(sheets).toContain(sheet);
        if (item.formula !== undefined) expect(item.formula.startsWith("=")).toBe(true);
        for (const s of item.setup.sheets) {
            for (const cell of Object.keys(s.cells)) expect(cell).toMatch(ADDRESS);
        }
        for (const name of item.setup.names ?? []) {
            expect(name.refersTo.startsWith("=")).toBe(true);
            if (name.scope !== undefined) expect(sheets).toContain(name.scope);
        }
        if ("spill" in item.expect) {
            expect(item.expect.spill.length).toBeGreaterThan(0);
            const width = item.expect.spill[0]?.length ?? 0;
            expect(width).toBeGreaterThan(0);
            for (const line of item.expect.spill) expect(line.length).toBe(width);
        }
        if (item.confidence === "check") expect(item.note).toBeTruthy();
        if (item.tolerance !== undefined) expect(item.tolerance).toBeGreaterThan(0);
    });
});

/** A stand-in engine: it only reads constants and the formula entered last. */
function fake(answers: Map<string, Value>): Runner {
    let setup: WorkbookSetup | undefined;
    return {
        load(next) {
            setup = next;
        },
        evaluate(cell) {
            const input = setup?.sheets[0]?.cells[cell];
            if (typeof input === "number") return input;
            return answers.get(cell) ?? null;
        },
    };
}

describe("runCase", () => {
    const item: ConformanceCase = {
        id: "demo-01",
        category: "dynamic-arrays",
        unit: "dynamic-arrays",
        setup: { sheets: [{ name: "Sheet1", cells: { A1: 1 } }] },
        formula: "=SEQUENCE(2)",
        target: "B1",
        expect: { spill: [[1], [2]] },
    };

    it("enters the formula as the last action", () => {
        expect(setupFor(item).actions).toEqual([
            { set: { sheet: "Sheet1", cell: "B1", input: "=SEQUENCE(2)" } },
        ]);
    });

    it("passes when every spilled cell matches", () => {
        const answers = new Map<string, Value>([
            ["B1", 1],
            ["B2", 2],
        ]);
        expect(runCase(fake(answers), item)).toEqual({ id: "demo-01", pass: true, mismatches: [] });
    });

    it("reports each cell that differs", () => {
        const answers = new Map<string, Value>([
            ["B1", 1],
            ["B2", { error: "#N/A" }],
        ]);
        expect(runCase(fake(answers), item).mismatches).toEqual([
            { cell: "B2", expected: 2, actual: { error: "#N/A" } },
        ]);
    });
});
