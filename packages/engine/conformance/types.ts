// The conformance table format. Plain data: any engine can be run against it through `Runner`.

export type ExcelError =
    "#DIV/0!" | "#N/A" | "#NAME?" | "#NULL!" | "#NUM!" | "#REF!" | "#VALUE!" | "#SPILL!" | "#CALC!";

export interface ErrorValue {
    error: ExcelError;
}

/** What a cell shows after calculation. An empty cell is null. */
export type Value = number | string | boolean | null | ErrorValue;

/**
 * What is typed or stored in a cell. A string that starts with "=" is a formula. Any other string
 * is stored as text exactly as written, so "42" is a number stored as text. Use `{ text }` for
 * text that starts with "=". Dates are serial numbers, as Excel stores them.
 */
export type CellInput = number | string | boolean | ErrorValue | { text: string };

export interface SheetSetup {
    name: string;
    cells: Record<string, CellInput>;
}

export interface NameSetup {
    name: string;
    /** What the name refers to, as Name Manager shows it: "=Sheet1!$A$1:$A$5" or "=0.2". */
    refersTo: string;
    /** A sheet name for a sheet-scoped name; workbook scope when absent. */
    scope?: string;
}

/** Edits applied in order after the cells and names are loaded. */
export type Action =
    | { deleteRows: { sheet: string; first: number; count: number } }
    | { deleteColumns: { sheet: string; first: string; count: number } }
    | { insertRows: { sheet: string; before: number; count: number } }
    | { deleteSheet: string }
    | { renameSheet: { from: string; to: string } }
    /** Copy and paste a cell, as Ctrl+C then Ctrl+V: relative references shift. */
    | { copy: { sheet: string; from: string; to: string } }
    | { set: { sheet: string; cell: string; input: CellInput } };

export interface WorkbookSetup {
    /** The first sheet is the active one; unqualified addresses refer to it. */
    sheets: SheetSetup[];
    names?: NameSetup[];
    actions?: Action[];
    /** Local date and time that TODAY and NOW read, as "2026-11-28T09:30:00". */
    now?: string;
}

export type Expected =
    | { value: number | string | boolean }
    | { error: ExcelError }
    /** The target anchors a spill: each row of values from the target down and right. */
    | { spill: Value[][] };

export type Category =
    | "aggregates"
    | "conditional-aggregates"
    | "logical"
    | "lookup"
    | "text"
    | "dates"
    | "financial"
    | "math"
    | "dynamic-arrays"
    | "let-lambda"
    | "names"
    | "sheets"
    | "references"
    | "errors"
    | "coercion"
    | "operators"
    | "implicit-intersection";

/** Exercise unit slugs, as used in exercise ids such as "formulas/lock-it-with-dollar". */
export type UnitTag =
    | "grid-basics"
    | "formulas"
    | "everyday-functions"
    | "text"
    | "dates-and-times"
    | "lookups"
    | "dynamic-arrays"
    | "let-and-lambda"
    | "financial-functions";

export interface ConformanceCase {
    /** Stable and unique, such as "sumifs-04". */
    id: string;
    category: Category;
    unit: UnitTag;
    setup: WorkbookSetup;
    /** Entered into `target` after the setup and its actions. Absent when the cell is in setup. */
    formula?: string;
    /** "C1" on the first sheet, or "Data!C1". */
    target: string;
    expect: Expected;
    /** Absolute tolerance for numbers; 1e-9 relative when absent. */
    tolerance?: number;
    /** "check" when the expected value is not yet confirmed in Excel. */
    confidence?: "check";
    /** The Excel behaviour the case relies on, with its source for the tricky ones. */
    note?: string;
}

/**
 * An engine under test. `load` replaces the whole workbook and applies its actions in order;
 * `evaluate` reads one cell ("C1" on the first sheet, or "Data!C1") after calculation.
 */
export interface Runner {
    load(setup: WorkbookSetup): void;
    evaluate(cell: string): Value;
}
