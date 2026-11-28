// Three hint levels per step: a nudge, something more specific, then the answer. The words come
// from the step; when it runs out, the first failing check speaks instead. Hints can point at
// cells: the cell that's wrong and, through the engine's precedents, the cells its formula reads.
import type { CheckFailure } from "../checks/types";
import type { ExerciseSheet } from "./sheet";
import { splitRef } from "./sheet";
import { code } from "./text";
import type { Message } from "./text";
import type { StepBase } from "./types";

export const HINT_LABELS = ["Nudge", "More specific", "The answer"] as const;

export type HintLevel = 1 | 2 | 3;

export interface Hint {
    readonly level: HintLevel;
    readonly message: Message;
    /** Cells to outline while the hint shows. */
    readonly cells: readonly string[];
}

export const hintLevel = (n: number): HintLevel => (n <= 1 ? 1 : n === 2 ? 2 : 3);

/** The cells and ranges a cell's formula names, such as ["D4", "H2"] or ["Prices!B2:B9"]. */
export function readsOf(sheet: ExerciseSheet, cell: string): string[] {
    const { sheet: on, range } = splitRef(cell);
    const name = on ?? sheet.firstSheet;
    try {
        return sheet.engine
            .precedents(name, range)
            .map((r) => (r.sheet === sheet.firstSheet ? r.address : `${r.sheet}!${r.address}`));
    } catch {
        return [];
    }
}

/** "`E4` reads `D4` and `H2`." for a hint about a formula. */
export function describeReads(sheet: ExerciseSheet, cell: string): Message | null {
    const reads = readsOf(sheet, cell);
    if (!reads.length) return null;
    const list = reads.map(code);
    const joined =
        list.length === 1 ? list[0] : `${list.slice(0, -1).join(", ")} and ${list.at(-1) ?? ""}`;
    return { lead: `${code(cell)} reads ${joined ?? ""}.` };
}

/** Cells to outline for a failure: the failing cells, and what their formulas read. */
export function hintCells(sheet: ExerciseSheet | null, failure: CheckFailure | null): string[] {
    if (!failure) return [];
    const reads = sheet ? failure.cells.flatMap((c) => readsOf(sheet, c)) : [];
    return [...new Set([...failure.cells, ...reads])];
}

/** The hint for a level, from the step's own hints or the first failing check. */
export function stepHint(
    step: StepBase,
    level: number,
    failure: CheckFailure | null,
    sheet: ExerciseSheet | null = null,
): Hint {
    const at = hintLevel(level);
    const hints = step.hints ?? [];
    const text = hints[Math.min(level, hints.length) - 1];
    const label = `${HINT_LABELS[at - 1]}.`;
    if (text !== undefined)
        return {
            level: at,
            message: { lead: label, detail: text },
            cells: hintCells(sheet, failure),
        };
    if (failure) return { level: at, message: failure.message, cells: hintCells(sheet, failure) };
    return {
        level: at,
        message: { lead: label, detail: "Look at the cell named in the task." },
        cells: [],
    };
}
