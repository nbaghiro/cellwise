// The engine port: everything the grid asks of a formula engine. The grid never parses or
// evaluates formulas itself; an engine adapter implements this over its own workbook.

export const ERROR_CODES = [
    "#DIV/0!",
    "#N/A",
    "#NAME?",
    "#NULL!",
    "#NUM!",
    "#REF!",
    "#VALUE!",
    "#CALC!",
    "#SPILL!",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface CellError {
    readonly kind: "error";
    readonly code: ErrorCode;
}

export type CellValue = number | string | boolean | null | CellError;

/**
 * Named number formats. "number" is #,##0.00, "integer" #,##0, "time" h:mm and "duration" [h]:mm,
 * which keeps counting past 24 hours.
 */
export type NumberFormat =
    "general" | "currency" | "percent" | "number" | "integer" | "date" | "time" | "duration";

export interface CellFormat {
    readonly number?: NumberFormat;
    /** A custom number format code such as "0.0%" or "[h]:mm"; it wins over `number`. */
    readonly code?: string;
    readonly bold?: boolean;
}

/** Where a cell sits in an Excel table, for drawing the header, banded rows and totals. */
export interface TableLook {
    readonly name: string;
    readonly header: boolean;
    readonly totals: boolean;
    /** Every other data row, starting with the first, is shaded. */
    readonly band: boolean;
}

/** A cell the workbook fills in after an entry, such as the rest of a calculated column. */
export interface EntryEffect {
    readonly addr: string;
    readonly input: string;
}

/** One cell in a workbook. `addr` is an A1 address without a sheet prefix. */
export interface CellRef {
    readonly sheet: string;
    readonly addr: string;
}

/** What changed: the cells written, or every cell after a recalculation. */
export type WorkbookChange =
    { readonly kind: "cells"; readonly cells: readonly CellRef[] } | { readonly kind: "all" };

export type CalculationMode = "auto" | "manual";

/** A defined name and the range it covers, such as Units on Sheet1!C2:C10. */
export interface NamedRange {
    readonly sheet: string;
    readonly range: string;
}

export interface WorkbookPort {
    /** Sheet names in tab order. */
    sheets(): readonly string[];
    /** What was typed into the cell: "42", "'123", "=A1*2", or "" when empty. */
    getInput(sheet: string, addr: string): string;
    /** Writes what the user typed; "" clears the cell. */
    setInput(sheet: string, addr: string, input: string): void;
    getValue(sheet: string, addr: string): CellValue;
    /** The cell's formula with its "=", or null for a constant or an empty cell. */
    getFormula(sheet: string, addr: string): string | null;
    getFormat(sheet: string, addr: string): CellFormat;
    setFormat(sheet: string, addr: string, format: CellFormat): void;
    /** The value as the cell shows it, with its number format applied. */
    display(sheet: string, addr: string): string;
    /** The A1 addresses that hold input on the sheet. */
    usedCells(sheet: string): readonly string[];
    /** Subscribes to changes; returns the unsubscribe function. */
    onChange(listener: (change: WorkbookChange) => void): () => void;

    /** Runs several writes as one change, so the engine recalculates once. */
    batch?(write: () => void): void;
    /** Resolves a defined name, case-insensitively. */
    resolveName?(name: string): NamedRange | null;
    /** Names a range for the whole workbook, as typing in the Name Box does. False if invalid. */
    defineName?(name: string, sheet: string, range: string): boolean;
    /** For a cell filled by a spilling formula, the address of the formula's cell. */
    spillSource?(sheet: string, addr: string): string | null;
    /** Whether a row, numbered from 1, is hidden, as a filter hides it. */
    isRowHidden?(sheet: string, row: number): boolean;
    /** The table a cell is in and where it sits in it, or null outside every table. */
    tableLook?(sheet: string, addr: string): TableLook | null;
    /**
     * Called after the learner enters something in a cell: grows a table the entry touches and
     * returns the cells a calculated column fills, which the grid writes as part of the same edit.
     */
    afterEntry?(sheet: string, addr: string): readonly EntryEffect[];
    /** Where a HYPERLINK cell points, such as "#Q1!A1", or null when it isn't a link. */
    linkAt?(sheet: string, addr: string): string | null;
    /** Cells caught in a circular reference, empty when there are none. */
    circularCells?(): readonly CellRef[];
    /** Moves a block as Cut and Paste do, repointing formulas that referred to it. */
    moveRange?(sheet: string, from: string, toSheet: string, to: string): void;
    calculation?: {
        mode(): CalculationMode;
        setMode(mode: CalculationMode): void;
        /** True while manual mode has left values out of date. */
        stale(): boolean;
        recalculate(): void;
    };
}

export const isError = (value: CellValue): value is CellError =>
    typeof value === "object" && value !== null;

export const cellError = (code: ErrorCode): CellError => ({ kind: "error", code });

export function asErrorCode(text: string): ErrorCode | null {
    const upper = text.trim().toUpperCase();
    return ERROR_CODES.find((code) => code === upper) ?? null;
}
