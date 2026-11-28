// Small helpers for writing the tables. They only build data.
import type {
    Category,
    CellInput,
    ConformanceCase,
    ErrorValue,
    ExcelError,
    Expected,
    UnitTag,
    Value,
    WorkbookSetup,
} from "./types";

const DAY_MS = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);

/** Excel's serial number for a date on or after 1 March 1900. Months and days may overflow. */
export function serial(year: number, month: number, day: number): number {
    return (Date.UTC(year, month - 1, day) - EPOCH) / DAY_MS;
}

export function columnNumber(letters: string): number {
    let n = 0;
    for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n;
}

export function columnLetters(n: number): string {
    let s = "";
    for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) {
        s = String.fromCharCode(65 + ((k - 1) % 26)) + s;
    }
    return s;
}

/** Lays a block of inputs out from `anchor`, row by row. null leaves a cell empty. */
export function block(anchor: string, data: (CellInput | null)[][]): Record<string, CellInput> {
    const match = /^([A-Z]+)(\d+)$/.exec(anchor);
    if (!match?.[1] || !match[2]) throw new Error(`Bad anchor ${anchor}`);
    const col = columnNumber(match[1]);
    const row = Number(match[2]);
    const cells: Record<string, CellInput> = {};
    data.forEach((line, r) => {
        line.forEach((input, c) => {
            if (input !== null) cells[`${columnLetters(col + c)}${row + r}`] = input;
        });
    });
    return cells;
}

export function sheet(cells: Record<string, CellInput> = {}, name = "Sheet1"): WorkbookSetup {
    return { sheets: [{ name, cells }] };
}

export const err = (error: ExcelError): ErrorValue => ({ error });
export const v = (value: number | string | boolean): Expected => ({ value });
export const e = (error: ExcelError): Expected => ({ error });
export const s = (spill: Value[][]): Expected => ({ spill });
/** A one-column spill. */
export const col = (...values: Value[]): Expected => ({ spill: values.map((x) => [x]) });
/** A one-row spill. */
export const row = (...values: Value[]): Expected => ({ spill: [values] });

type Extra = Partial<Pick<ConformanceCase, "tolerance" | "confidence" | "note" | "unit">> & {
    setup?: WorkbookSetup;
    target?: string;
};

/**
 * Numbers cases within a group in the order they are written: prefix-01, prefix-02 and so on.
 * Append new cases at the end of a group so existing ids stay stable.
 */
export function group(
    prefix: string,
    category: Category,
    unit: UnitTag,
    setup: WorkbookSetup = sheet(),
    target = "Z1",
) {
    const cases: ConformanceCase[] = [];
    const add = (formula: string | undefined, expect: Expected, extra: Extra = {}): void => {
        const { setup: own, target: ownTarget, unit: ownUnit, ...rest } = extra;
        const id = `${prefix}-${String(cases.length + 1).padStart(2, "0")}`;
        const item: ConformanceCase = {
            id,
            category,
            unit: ownUnit ?? unit,
            setup: own ?? setup,
            target: ownTarget ?? target,
            expect,
            ...rest,
        };
        if (formula !== undefined) item.formula = formula;
        cases.push(item);
    };
    return { cases, add };
}
