// Display rules for values and number formats, and how a typed constant becomes a value. Engine
// adapters may use these so every engine shows a value the same way.
import type { CellFormat, CellValue } from "./port";
import { asErrorCode, cellError, isError } from "./port";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EPOCH = Date.UTC(1899, 11, 30);
const DAY = 86_400_000;

/** Excel's serial number for a calendar date, read in local time. */
export function dateSerial(date: Date): number {
    return Math.round(
        (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - EPOCH) / DAY,
    );
}

/** "20 Nov 2026" for a serial number. */
export function formatDate(serial: number): string {
    const d = new Date(EPOCH + Math.floor(serial) * DAY);
    return `${String(d.getUTCDate())} ${MONTHS[d.getUTCMonth()] ?? ""} ${String(d.getUTCFullYear())}`;
}

const grouped = (n: number, digits: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** A number in the General format, as the status bar and unformatted cells show it. */
export function formatGeneral(n: number): string {
    if (!Number.isFinite(n)) return "#NUM!";
    return String(+n.toFixed(6));
}

export function formatValue(value: CellValue, format: CellFormat = {}): string {
    if (value === null) return "";
    if (isError(value)) return value.code;
    if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
    if (typeof value === "string") return value;
    switch (format.number ?? "general") {
        case "currency":
            return `${value < 0 ? "-" : ""}$${grouped(Math.abs(value), 2)}`;
        case "percent":
            return `${(value * 100).toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
        case "integer":
            return grouped(Math.round(value), 0);
        case "date":
            return formatDate(value);
        case "general":
            return formatGeneral(value);
    }
}

/** True for text that would read as a number if it weren't stored as text. */
export const looksNumeric = (text: string): boolean =>
    text.trim() !== "" && !Number.isNaN(Number(text.replace(/[$,%]/g, "")));

/**
 * The value of a typed constant: numbers (with $, thousands commas or %), TRUE and FALSE, error
 * codes and text. A leading apostrophe keeps the rest as text. Formulas are the engine's job.
 */
export function parseConstant(input: string): CellValue {
    if (input === "") return null;
    if (input.startsWith("'")) return input.slice(1);
    const trimmed = input.trim();
    const upper = trimmed.toUpperCase();
    if (upper === "TRUE" || upper === "FALSE") return upper === "TRUE";
    const code = asErrorCode(trimmed);
    if (code) return cellError(code);
    const m = /^(-?)\$?([\d,]*\.?\d+(?:e[+-]?\d+)?)(%?)$/i.exec(trimmed);
    if (m?.[2] !== undefined && /^\d{1,3}(,\d{3})*(\.\d+)?$|^[\d.]+(e[+-]?\d+)?$/i.test(m[2])) {
        const n = Number(m[2].replace(/,/g, "")) * (m[1] ? -1 : 1);
        if (!Number.isNaN(n)) return m[3] ? n / 100 : n;
    }
    return input;
}
