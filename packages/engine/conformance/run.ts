// Runs cases against any Runner and reports what differed. Engine-agnostic.
import { columnLetters, columnNumber } from "./build";
import type { ConformanceCase, Runner, Value, WorkbookSetup } from "./types";

export interface Mismatch {
    cell: string;
    expected: Value;
    actual: Value;
}

export interface CaseResult {
    id: string;
    pass: boolean;
    mismatches: Mismatch[];
    /** Set when the runner threw. */
    thrown?: string;
}

/** Splits "Data!C1" into its sheet and address; a bare "C1" has no sheet. */
export function splitTarget(target: string): { sheet: string | undefined; address: string } {
    const bang = target.lastIndexOf("!");
    if (bang < 0) return { sheet: undefined, address: target };
    return { sheet: target.slice(0, bang), address: target.slice(bang + 1) };
}

function offset(target: string, rows: number, cols: number): string {
    const { sheet, address } = splitTarget(target);
    const match = /^([A-Z]+)(\d+)$/.exec(address);
    if (!match?.[1] || !match[2]) throw new Error(`Bad address ${target}`);
    const cell = `${columnLetters(columnNumber(match[1]) + cols)}${Number(match[2]) + rows}`;
    return sheet === undefined ? cell : `${sheet}!${cell}`;
}

/** The setup a runner loads: the case's own, with the formula entered after its actions. */
export function setupFor(item: ConformanceCase): WorkbookSetup {
    if (item.formula === undefined) return item.setup;
    const first = item.setup.sheets[0]?.name ?? "Sheet1";
    const { sheet, address } = splitTarget(item.target);
    return {
        ...item.setup,
        actions: [
            ...(item.setup.actions ?? []),
            { set: { sheet: sheet ?? first, cell: address, input: item.formula } },
        ],
    };
}

function same(expected: Value, actual: Value, tolerance: number | undefined): boolean {
    if (typeof expected === "number" && typeof actual === "number") {
        const diff = Math.abs(expected - actual);
        if (tolerance !== undefined) return diff <= tolerance;
        return diff <= 1e-9 * Math.max(1, Math.abs(expected));
    }
    if (expected !== null && typeof expected === "object") {
        return actual !== null && typeof actual === "object" && actual.error === expected.error;
    }
    return expected === actual;
}

export function runCase(runner: Runner, item: ConformanceCase): CaseResult {
    const mismatches: Mismatch[] = [];
    try {
        runner.load(setupFor(item));
        const expect = item.expect;
        const grid: Value[][] =
            "spill" in expect
                ? expect.spill
                : [["error" in expect ? { error: expect.error } : expect.value]];
        grid.forEach((line, r) => {
            line.forEach((expected, c) => {
                const cell = offset(item.target, r, c);
                const actual = runner.evaluate(cell);
                if (!same(expected, actual, item.tolerance)) {
                    mismatches.push({ cell, expected, actual });
                }
            });
        });
    } catch (error) {
        return {
            id: item.id,
            pass: false,
            mismatches,
            thrown: error instanceof Error ? error.message : String(error),
        };
    }
    return { id: item.id, pass: mismatches.length === 0, mismatches };
}

export function runAll(runner: Runner, cases: readonly ConformanceCase[]): CaseResult[] {
    return cases.map((item) => runCase(runner, item));
}
