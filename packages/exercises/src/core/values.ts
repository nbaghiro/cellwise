// Comparing and showing cell values the way checks need: numbers within a tolerance, errors by
// code, and values written in a cell's number format for messages.
import { cellError, formatValue, isError } from "@cellwise/grid/model";
import type { CellFormat, CellValue, ErrorCode } from "@cellwise/grid/model";

/** A value an author expects: a number, text, TRUE or FALSE, an error code such as "#N/A", or null. */
export type Scalar = number | string | boolean | null;

const ERRORS = new Set<string>([
    "#DIV/0!",
    "#N/A",
    "#NAME?",
    "#NULL!",
    "#NUM!",
    "#REF!",
    "#VALUE!",
    "#CALC!",
    "#SPILL!",
]);

const isErrorCode = (text: string): text is ErrorCode => ERRORS.has(text);

/** Reads an author's value: "#N/A" becomes the error, anything else stays as written. */
export function toCellValue(value: Scalar): CellValue {
    if (typeof value === "string" && isErrorCode(value)) return cellError(value);
    return value;
}

export interface CompareOptions {
    /** Largest difference between two numbers that still counts as equal. */
    readonly tolerance?: number;
    readonly ignoreCase?: boolean;
}

export const DEFAULT_TOLERANCE = 1e-9;

export function sameValue(actual: CellValue, expected: CellValue, options: CompareOptions = {}) {
    if (isError(actual) || isError(expected))
        return isError(actual) && isError(expected) && actual.code === expected.code;
    if (typeof actual === "number" && typeof expected === "number")
        return Math.abs(actual - expected) <= (options.tolerance ?? DEFAULT_TOLERANCE);
    if (typeof actual === "string" && typeof expected === "string" && options.ignoreCase)
        return actual.toLowerCase() === expected.toLowerCase();
    if (expected === null) return actual === null || actual === "";
    return actual === expected;
}

/** A value as a cell with the given format shows it, for messages: "$54.00", "#N/A", "TRUE". */
export function showValue(value: CellValue, format: CellFormat = {}): string {
    if (value === null || value === "") return "nothing";
    return formatValue(value, format);
}

/** Text compared the way Excel's filters and lists do: trimmed, ignoring case. */
export const sameText = (a: string, b: string): boolean =>
    a.trim().toLowerCase() === b.trim().toLowerCase();

/** A value read as the text a list or filter shows. */
export function valueText(value: CellValue): string {
    if (value === null) return "";
    if (isError(value)) return value.code;
    if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
    return String(value);
}
