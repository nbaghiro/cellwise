// The shape the conformance suite drives an engine through, so engines can be compared on the same tables.

import { CellError, type ErrorCode } from "./values";
import { type RawInput, Workbook } from "./workbook";

export interface ConformanceSetup {
    /** Inputs per sheet: values, text (with a leading apostrophe to keep digits as text) or formulas. */
    sheets?: Record<string, Record<string, RawInput>>;
    /** Inputs by address, with an optional sheet prefix such as `Prices!B2`. */
    cells?: Record<string, RawInput>;
    /** Defined names, such as `{ TaxRate: "=Sheet1!$B$1" }`. */
    names?: Record<string, string>;
    /** The date serial TODAY and NOW return. */
    now?: number;
    seed?: number;
}

export type ConformanceValue = number | string | boolean | null | { error: ErrorCode };

export interface EngineAdapter {
    load(setup: ConformanceSetup): void;
    /** The value of a cell such as `B4` or `Sheet2!B4`, or of a formula such as `=SUM(A1:A3)`. */
    evaluate(cell: string): ConformanceValue;
}

function splitRef(ref: string, fallback: string): [string, string] {
    const bang = ref.lastIndexOf("!");
    if (bang < 0) return [fallback, ref];
    let sheet = ref.slice(0, bang);
    if (sheet.startsWith("'") && sheet.endsWith("'"))
        sheet = sheet.slice(1, -1).replace(/''/g, "'");
    return [sheet, ref.slice(bang + 1)];
}

const SCRATCH = "XFD1048576";

export function createAdapter(): EngineAdapter {
    let wb = new Workbook();
    return {
        load(setup) {
            const named = new Set<string>(Object.keys(setup.sheets ?? {}));
            for (const ref of Object.keys(setup.cells ?? {})) {
                if (ref.includes("!")) named.add(splitRef(ref, "Sheet1")[0]);
            }
            const sheets = named.size ? [...named] : ["Sheet1"];
            wb = new Workbook({
                sheets,
                ...(setup.now === undefined ? {} : { now: setup.now }),
                ...(setup.seed === undefined ? {} : { seed: setup.seed }),
            });
            const first = sheets[0] ?? "Sheet1";
            for (const [sheet, cells] of Object.entries(setup.sheets ?? {}))
                wb.setInputs(sheet, cells);
            const loose: Record<string, Record<string, RawInput>> = {};
            for (const [ref, raw] of Object.entries(setup.cells ?? {})) {
                const [sheet, addr] = splitRef(ref, first);
                (loose[sheet] ??= {})[addr] = raw;
            }
            for (const [sheet, cells] of Object.entries(loose)) wb.setInputs(sheet, cells);
            for (const [name, refersTo] of Object.entries(setup.names ?? {}))
                wb.defineName(name, refersTo);
        },
        evaluate(cell) {
            const first = wb.sheets()[0] ?? "Sheet1";
            let value;
            if (cell.startsWith("=")) {
                wb.setInput(first, SCRATCH, cell);
                value = wb.getValue(first, SCRATCH);
                wb.setInput(first, SCRATCH, null);
            } else {
                const [sheet, addr] = splitRef(cell, first);
                value = wb.getValue(sheet, addr);
            }
            return value instanceof CellError ? { error: value.code } : value;
        },
    };
}
