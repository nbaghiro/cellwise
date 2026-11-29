// Task run: a short list of sheet tasks against the clock, done with the keyboard. Each task ticks
// off as soon as the sheet (or the selection) matches, records its split and shows the next. The
// goals and the timing rules live here; the renderer keeps the clock and the personal best.
import { runChecks } from "../core/runner";
import type { StepSession } from "../core/session";
import type { Check } from "../checks/types";
import { defineFormat } from "../core/format";
import type { CellInput, ExerciseSheet, SheetSpec } from "../core/sheet";
import type { RichText } from "../core/text";
import type { StepBase } from "../core/types";

/** What a task needs: one active cell, a selected range, or checks on the sheet. */
export type RunGoal =
    | { readonly kind: "active"; readonly cell: string }
    | { readonly kind: "selection"; readonly range: string }
    | { readonly kind: "checks"; readonly checks: readonly Check[] };

export interface RunTask {
    readonly task: RichText;
    readonly goal: RunGoal;
    /** The keys that do it, for the hint, such as "[[jumpDown]]". */
    readonly keys: RichText;
    /** The author's target split in seconds, which shapes the split targets against a best. */
    readonly pace: number;
}

export interface RunStep extends StepBase {
    readonly tasks: readonly RunTask[];
    /** Where personal bests are kept: the exercise id, such as "grid-basics/seven-tasks". */
    readonly record: string;
}

/** Whether a task's goal holds for the sheet and the grid's current selection. */
export function goalMet(goal: RunGoal, sheet: ExerciseSheet, selection: string): boolean {
    switch (goal.kind) {
        case "active":
            return selection === goal.cell;
        case "selection":
            return selection === goal.range;
        case "checks":
            return runChecks(goal.checks, sheet).ok;
    }
}

/** Seconds to one decimal, as the timer and splits show them: "12.3". */
export const seconds = (s: number): string => s.toFixed(1);

/**
 * The split each task should beat against a stored best: the best total shared out in the
 * proportions of the author's pace. Null without a best.
 */
export function splitTargets(tasks: readonly RunTask[], best: number | null): number[] | null {
    if (best === null) return null;
    const total = tasks.reduce((a, t) => a + t.pace, 0) || 1;
    return tasks.map((t) => (best * t.pace) / total);
}

export type RunResult =
    | { readonly kind: "best"; readonly total: number; readonly faster: number | null }
    | { readonly kind: "done"; readonly total: number; readonly slower: number };

/** A finished run against the stored best. A first run is a best with nothing to compare. */
export function runResult(total: number, best: number | null): RunResult {
    if (best === null) return { kind: "best", total, faster: null };
    if (total < best) return { kind: "best", total, faster: best - total };
    return { kind: "done", total, slower: total - best };
}

const ROWS = 24;
const LAST = ROWS + 1;

/** The reference's revenue table: 24 rows over A1:E25, with the first Revenue formula in E2. */
export const REVENUE_SHEET: SheetSpec = (() => {
    const regions = ["North", "South", "East", "West"];
    const reps = ["Ana", "Ben", "Chen", "Dee", "Eli"];
    const cells: Record<string, CellInput> = {
        A1: "Region",
        B1: "Rep",
        C1: "Units",
        D1: "Price",
        E1: "Revenue",
    };
    const formats: Record<string, { number: "currency" }> = {};
    for (let r = 2; r <= LAST; r++) {
        const row = String(r);
        cells[`A${row}`] = regions[(r * 7) % 4] ?? "";
        cells[`B${row}`] = reps[(r * 3) % 5] ?? "";
        cells[`C${row}`] = 10 + ((r * 37) % 80);
        cells[`D${row}`] = [12, 18, 24, 30][r % 4] ?? 12;
        formats[`D${row}`] = { number: "currency" };
    }
    cells["E2"] = "=C2*D2";
    return {
        cells,
        formats,
        rows: LAST,
        cols: 5,
        widths: { A: 90, B: 80, C: 70, D: 70, E: 110 },
        headers: ["A1:E1"],
        start: "A1",
    };
})();

const last = String(LAST);

export const SAMPLE_TASKS: readonly RunTask[] = [
    {
        task: "Jump to the last row of the data.",
        goal: { kind: "active", cell: `A${last}` },
        keys: "[[jumpDown]]",
        pace: 2.1,
    },
    { task: "Go back to A1.", goal: { kind: "active", cell: "A1" }, keys: "[[home]]", pace: 3.4 },
    {
        task: `Select E2 down to E${last}.`,
        goal: { kind: "selection", range: `E2:E${last}` },
        keys: "Shift and the down arrow, from `E2`",
        pace: 3.0,
    },
    {
        task: "Fill the Revenue formula down.",
        goal: {
            kind: "checks",
            checks: [
                {
                    kind: "value",
                    cells: `E2:E${last}`,
                    expect: { formula: "=C2*D2" },
                    formula: true,
                },
            ],
        },
        keys: "[[fillDown]]",
        pace: 1.8,
    },
    {
        task: "Format the selection as currency.",
        goal: {
            kind: "checks",
            checks: [{ kind: "format", cells: `E2:E${last}`, number: "currency" }],
        },
        keys: "[[currency]]",
        pace: 2.6,
    },
    {
        task: "Select the whole table.",
        goal: { kind: "selection", range: `A1:E${last}` },
        keys: "[[selectRegion]]",
        pace: 4.2,
    },
    {
        task: "Bold the header row.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "A1:E1", bold: true }] },
        keys: "[[jumpUp]], then [[selectRow]], then [[bold]]",
        pace: 3.9,
    },
];

const SAMPLE_STEP: RunStep = {
    format: "run",
    title: "Seven tasks",
    task: "Do each task with the keyboard. The timer starts on your first key.",
    tasks: SAMPLE_TASKS,
    record: "samples/run",
    layout: "split",
};

/** How far a replayed run has got, by session, reset when the step changes. */
const progress = new WeakMap<StepSession, { step: RunStep; done: number }>();

/** Ticks off each task whose goal holds after a replayed action, as the renderer does. */
function observeRun(step: RunStep, session: StepSession, selection: string): void {
    const sheet = session.state.sheet;
    if (!sheet) return;
    let state = progress.get(session);
    if (state?.step !== step) {
        state = { step, done: 0 };
        progress.set(session, state);
        const tracked = state;
        session.bind({
            check: () => {
                if (tracked.done >= step.tasks.length) session.pass({ lead: "Run done." });
                else
                    session.fail({
                        lead: `${String(step.tasks.length - tracked.done)} tasks are left.`,
                    });
            },
        });
    }
    let task = step.tasks[state.done];
    while (task && goalMet(task.goal, sheet, selection)) {
        state.done++;
        task = step.tasks[state.done];
    }
}

const run = defineFormat<RunStep>({
    id: "run",
    label: "Task run",
    icon: "timer",
    kicker: "Task run",
    family: "drill",
    description:
        "A handful of sheet tasks against the clock, done with the keyboard, with a split for each and your personal best.",
    desktopOnly: true,
    live: false,
    idle: () => "Use the keyboard. Each task ticks off as soon as the sheet matches.",
    validate(step) {
        const problems: string[] = [];
        if (!step.tasks.length) problems.push("A task run needs at least one task");
        if (!step.record.includes("/")) problems.push("A task run's record is its exercise id");
        for (const [i, t] of step.tasks.entries())
            if (!(t.pace > 0)) problems.push(`Task ${String(i + 1)} needs a pace above zero`);
        return problems;
    },
    observe: observeRun,
    sample: {
        format: "run",
        sheet: REVENUE_SHEET,
        steps: [SAMPLE_STEP],
    },
});

export default run;
