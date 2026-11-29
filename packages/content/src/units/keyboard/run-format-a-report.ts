import type { RunStep, RunTask } from "@cellwise/exercises/formats/run";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** A month's spending against budget, with every formula written and no formatting yet. */
const SPENDING: SheetSpec = {
    rows: 8,
    cols: 5,
    cells: {
        A1: "Category",
        B1: "Budget",
        C1: "Actual",
        D1: "Difference",
        E1: "Over budget",
        A2: "Rent",
        B2: 2400,
        C2: 2400,
        A3: "Wages",
        B3: 8600,
        C3: 9120,
        A4: "Stock",
        B4: 3100,
        C4: 2875,
        A5: "Utilities",
        B5: 450,
        C5: 512,
        A6: "Marketing",
        B6: 600,
        C6: 690,
        A7: "Total",
        B7: "=SUM(B2:B6)",
        C7: "=SUM(C2:C6)",
        D2: "=C2-B2",
        D3: "=C3-B3",
        D4: "=C4-B4",
        D5: "=C5-B5",
        D6: "=C6-B6",
        D7: "=C7-B7",
        E2: "=D2/B2",
        E3: "=D3/B3",
        E4: "=D4/B4",
        E5: "=D5/B5",
        E6: "=D6/B6",
        E7: "=D7/B7",
    },
    widths: { A: 100, B: 100, C: 100, D: 100, E: 110 },
    start: "A1",
};

const TASKS: readonly RunTask[] = [
    {
        task: "Bold the headers in `A1:E1`.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "A1:E1", bold: true }] },
        keys: "Shift+→ four times from `A1`, then [[bold]]",
        pace: 3,
    },
    {
        task: "Show the money in `B2:D7` as currency.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "B2:D7", number: "currency" }] },
        keys: "From `B2`, Shift+→ twice and Shift+↓ five times, then [[currency]]",
        pace: 4,
    },
    {
        task: "Show `E2:E7` as percentages.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "E2:E7", number: "percent" }] },
        keys: "From `E2`, Shift+↓ five times, then [[percent]]",
        pace: 3,
    },
    {
        task: "Bold the total row, `A7:E7`.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "A7:E7", bold: true }] },
        keys: "From `A7`, Shift+→ four times, then [[bold]]",
        pace: 3,
    },
];

const run: RunStep = {
    format: "run",
    title: "Tidy the report",
    task: "Make the spending report readable with the keyboard. The timer starts on your first key.",
    concept:
        "Each task ticks off as soon as the sheet matches, and the next one shows. Restart the run to try for a faster time.",
    tasks: TASKS,
    record: "keyboard/run-format-a-report",
    sheet: SPENDING,
    start: "A1",
    layout: "split",
    // Every task's end state, so the run can also be checked without the timer.
    checks: TASKS.flatMap((t) => (t.goal.kind === "checks" ? t.goal.checks : [])),
    solution: [
        { do: "select", range: "A1:E1" },
        { do: "keys", shortcut: "bold" },
        { do: "select", range: "B2:D7" },
        { do: "keys", shortcut: "currency" },
        { do: "select", range: "E2:E7" },
        { do: "keys", shortcut: "percent" },
        { do: "select", range: "A7:E7" },
        { do: "keys", shortcut: "bold" },
    ],
};

export default defineExercise({
    slug: "run-format-a-report",
    title: "Run: Format a report",
    description: "A timed run that formats a spending report with the keyboard.",
    level: "stretch",
    minutes: 6,
    icon: "paintbrush",
    access: "pro",
    format: "run",
    steps: [run],
});
