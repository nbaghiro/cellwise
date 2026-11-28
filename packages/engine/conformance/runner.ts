// Drives our Workbook through the tables' Runner interface.
import { CellError, shiftFormula, Workbook, type RawInput } from "../src/index";
import { columnNumber } from "./build";
import { splitTarget } from "./run";
import type { Action, CellInput, Runner, Value, WorkbookSetup } from "./types";

/** A table input as a cell would store it: plain text keeps a leading apostrophe. */
export function rawInput(input: CellInput): RawInput {
    if (typeof input === "number" || typeof input === "boolean") return input;
    if (typeof input === "string") return input.startsWith("=") ? input : `'${input}`;
    if ("text" in input) return `'${input.text}`;
    return input.error;
}

function cellParts(address: string): { row: number; col: number } {
    const match = /^\$?([A-Z]+)\$?(\d+)$/.exec(address);
    if (!match?.[1] || !match[2]) throw new Error(`Bad address ${address}`);
    return { row: Number(match[2]), col: columnNumber(match[1]) };
}

function apply(wb: Workbook, action: Action): void {
    if ("set" in action) {
        const { sheet, cell, input } = action.set;
        wb.setInput(sheet, cell, rawInput(input));
    } else if ("copy" in action) {
        const { sheet, from, to } = action.copy;
        const a = cellParts(from);
        const b = cellParts(to);
        const formula = wb.getFormula(sheet, from);
        const input =
            formula === null
                ? wb.getInput(sheet, from)
                : shiftFormula(formula, b.row - a.row, b.col - a.col);
        wb.setInput(sheet, to, input);
    } else if ("renameSheet" in action) {
        wb.renameSheet(action.renameSheet.from, action.renameSheet.to);
    } else if ("deleteSheet" in action) {
        wb.removeSheet(action.deleteSheet);
    } else if ("insertRows" in action) {
        const { sheet, before, count } = action.insertRows;
        wb.insertRows(sheet, before, count);
    } else if ("deleteRows" in action) {
        const { sheet, first, count } = action.deleteRows;
        wb.deleteRows(sheet, first, count);
    } else {
        const { sheet, first, count } = action.deleteColumns;
        wb.deleteColumns(sheet, columnNumber(first), count);
    }
}

export function createRunner(): Runner {
    let wb = new Workbook();
    return {
        load(setup: WorkbookSetup) {
            wb = new Workbook({
                sheets: setup.sheets.map((s) => s.name),
                seed: 7,
                ...(setup.now === undefined ? {} : { now: new Date(setup.now) }),
            });
            for (const sheet of setup.sheets) {
                const entries: Record<string, RawInput> = {};
                for (const [cell, input] of Object.entries(sheet.cells))
                    entries[cell] = rawInput(input);
                wb.setInputs(sheet.name, entries);
            }
            for (const name of setup.names ?? [])
                wb.defineName(name.name, name.refersTo, name.scope);
            for (const action of setup.actions ?? []) apply(wb, action);
        },
        evaluate(cell: string): Value {
            const { sheet, address } = splitTarget(cell);
            const value = wb.getValue(sheet ?? wb.sheets()[0] ?? "Sheet1", address);
            return value instanceof CellError ? { error: value.code } : value;
        },
    };
}
