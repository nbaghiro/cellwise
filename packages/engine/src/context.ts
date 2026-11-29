import type { Ast } from "./parser";
import type {
    Area,
    ArrayValue,
    Binding,
    CellError,
    LambdaValue,
    Scalar,
    Scope,
    Value,
} from "./values";

/** What the evaluator needs from the workbook around it. */
export interface EvalHost {
    sheetId(name: string): number | undefined;
    /** Sheets from `from` to `to` in tab order, for 3-D references. */
    sheetSpan(from: string, to: string): number[] | undefined;
    /** A cell's value, calculating it first when it is stale. */
    cell(sheet: number, row: number, col: number): Scalar;
    /** The values of an area, row by row; the workbook may reuse them while nothing in it changes. */
    range(area: Area): ArrayValue;
    /** The spill range anchored at a cell, for `A2#`. */
    spillArea(sheet: number, row: number, col: number): Area | CellError;
    /** The used extent of a sheet, to bound whole-column and whole-row references. */
    extent(sheet: number): { rows: number; cols: number };
    /** A defined name's formula, scoped to a sheet first and then the workbook. */
    name(name: string, sheet: number): { ast: Ast; sheet: number } | undefined;
    /** Resolves a structured reference such as `Table1[Price]` or `[@Qty]`. */
    structured(table: string | null, spec: string, sheet: number, row: number, col: number): Value;
    formula(sheet: number, row: number, col: number): string | null;
    rowHidden(sheet: number, row: number): boolean;
    /** Whether a filter hides the row, which SUBTOTAL leaves out whatever its code. */
    rowFiltered(sheet: number, row: number): boolean;
    sheetNames(): string[];
    now(): number;
    random(): number;
    /** Records that the formula being calculated read cells it couldn't name in advance. */
    markVolatile(): void;
}

export interface Context {
    readonly host: EvalHost;
    readonly sheet: number;
    readonly row: number;
    readonly col: number;
    readonly scope: Scope;
    /** Calls a LAMBDA; `OMITTED` stands for an argument left empty. */
    apply(fn: LambdaValue, args: readonly Binding[]): Value;
    /** A defined name's value, as the formula's sheet (or `sheet`) sees it; undefined if unknown. */
    nameValue(name: string, sheet?: number): Value | undefined;
}
