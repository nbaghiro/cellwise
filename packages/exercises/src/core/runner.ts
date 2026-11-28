// Runs a step's checks against its sheet: once on demand (the Check button, the server re-check,
// check:content), or on every edit for live formats. Every check runs, so the outcome can mark all
// the cells that passed and name the first thing still wrong.
import { evaluateCheck } from "../checks";
import type { Check, CheckFailure } from "../checks/types";
import type { ExerciseSheet } from "./sheet";

// Every runtime the package runs in has it; the package's lib settings don't declare it.
declare const queueMicrotask: (callback: () => void) => void;

export interface StepOutcome {
    readonly ok: boolean;
    readonly failures: readonly CheckFailure[];
    /** The failure the player names: the first in the order the checks were written. */
    readonly first: CheckFailure | null;
    /** Cells that passed their checks. */
    readonly passed: readonly string[];
}

export interface RunOptions {
    /** The sheet as the step started, for checks that compare with it. */
    readonly initial?: ExerciseSheet;
}

export function runChecks(
    checks: readonly Check[],
    sheet: ExerciseSheet,
    options: RunOptions = {},
): StepOutcome {
    const ctx = { sheet, ...(options.initial ? { initial: options.initial } : {}) };
    const failures: CheckFailure[] = [];
    const passed: string[] = [];
    for (const check of checks) {
        const result = evaluateCheck(check, ctx);
        if (result.ok) passed.push(...result.cells);
        else {
            const { ok: _ok, ...failure } = result;
            failures.push(failure);
        }
    }
    return { ok: failures.length === 0, failures, first: failures[0] ?? null, passed };
}

export interface CheckWatch {
    /** Runs the checks now and reports the outcome. */
    run(): StepOutcome;
    stop(): void;
}

/**
 * Re-runs the checks after each change to the sheet. Changes in one task (a fill writes many cells)
 * are run once, on the next microtask.
 */
export function watchChecks(
    checks: readonly Check[],
    sheet: ExerciseSheet,
    listener: (outcome: StepOutcome) => void,
    options: RunOptions = {},
): CheckWatch {
    let queued = false;
    let stopped = false;
    const run = (): StepOutcome => {
        const outcome = runChecks(checks, sheet, options);
        if (!stopped) listener(outcome);
        return outcome;
    };
    const off = sheet.onChange(() => {
        if (queued || stopped) return;
        queued = true;
        queueMicrotask(() => {
            queued = false;
            if (!stopped) run();
        });
    });
    return {
        run,
        stop: () => {
            stopped = true;
            off();
        },
    };
}
