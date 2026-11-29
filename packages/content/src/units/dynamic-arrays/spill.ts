// Shared by this unit's exercises: what a spilled result should hold, cell by cell.
import type { Expected, Messages } from "@cellwise/exercises";

/**
 * One expectation per cell of a rows-by-cols result, in reading order: the value the formula
 * spills there. Write the formula's references with $ so they stay put in every cell.
 */
export function spilled(formula: string, rows: number, cols = 1): Expected[] {
    const body = formula.replace(/^=/, "");
    const out: Expected[] = [];
    for (let r = 1; r <= rows; r++)
        for (let c = 1; c <= cols; c++)
            out.push({ formula: `=INDEX(${body},${String(r)},${String(c)})` });
    return out;
}

/** Messages for a value check over a spill that starts in `anchor`. */
export function spillMessages(anchor: string, wrong?: string): Messages {
    return {
        empty: {
            lead: "{cell} is empty.",
            detail: `Write one formula in \`${anchor}\` and let it spill.`,
        },
        error: {
            lead: "{cell} shows {value}.",
            detail: "If it's #SPILL!, clear the cells the result needs. Otherwise check the ranges the formula reads.",
        },
        ...(wrong ? { wrong: { lead: "{cell} shows {value}.", detail: wrong } } : {}),
    };
}

/** Rows a to b as numbers, for building cell maps. */
export const rowsFrom = (a: number, b: number): number[] =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** The same format for every cell of the columns over the rows. */
export function formatCells<T>(
    cols: readonly string[],
    rows: readonly number[],
    format: T,
): Record<string, T> {
    return Object.fromEntries(cols.flatMap((c) => rows.map((r) => [`${c}${String(r)}`, format])));
}
