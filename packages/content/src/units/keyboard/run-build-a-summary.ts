import type { RunStep, RunTask } from "@cellwise/exercises/formats/run";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const QUARTERS: SheetSpec = {
    rows: 7,
    cols: 7,
    cells: {
        A1: "Region",
        B1: "Q1",
        C1: "Q2",
        D1: "Q3",
        E1: "Q4",
        F1: "Year",
        G1: "Share",
        A2: "North",
        B2: 12400,
        C2: 13150,
        D2: 14020,
        E2: 15300,
        A3: "South",
        B3: 9800,
        C3: 10250,
        D3: 9900,
        E3: 11400,
        A4: "East",
        B4: 15600,
        C4: 14900,
        D4: 16250,
        E4: 17100,
        A5: "West",
        B5: 8700,
        C5: 9450,
        D5: 10100,
        E5: 10800,
        A6: "Total",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "D", "E", "F"].flatMap((c) =>
                [2, 3, 4, 5, 6].map((r) => [`${c}${String(r)}`, cur]),
            ),
        ),
        A6: { bold: true },
    },
    widths: { A: 90, B: 100, C: 100, D: 100, E: 100, F: 110 },
    locked: ["A1:G1", "A2:E5", "A6"],
    headers: ["A1:G1"],
    start: "B6",
};

const TASKS: readonly RunTask[] = [
    {
        task: "Total Q1 in `B6`.",
        goal: {
            kind: "checks",
            checks: [
                {
                    kind: "value",
                    cells: "B6",
                    expect: { formula: "=SUM(B2:B5)" },
                    formula: true,
                    changes: [{ set: { B3: 10000 }, label: "South's Q1 changed to $10,000.00" }],
                },
            ],
        },
        keys: "[[autoSum]] and Enter, or type `=SUM(B2:B5)`",
        pace: 2.5,
    },
    {
        task: "Fill the total right to `E6`.",
        goal: {
            kind: "checks",
            checks: [
                {
                    kind: "value",
                    cells: "C6:E6",
                    expect: { formula: "=SUM(C2:C5)" },
                    formula: true,
                    changes: [{ set: { D4: 16000 }, label: "East's Q3 changed to $16,000.00" }],
                },
            ],
        },
        keys: "Shift+→ three times from `B6`, then [[fillRight]]",
        pace: 3,
    },
    {
        task: "In `F2`, add up North's year. Fill it down to `F6`.",
        goal: {
            kind: "checks",
            checks: [
                {
                    kind: "value",
                    cells: "F2:F6",
                    expect: { formula: "=SUM(B2:E2)" },
                    formula: true,
                    changes: [{ set: { C5: 9000 }, label: "West's Q2 changed to $9,000.00" }],
                },
            ],
        },
        keys: "`=SUM(B2:E2)`, then Shift+↓ to `F6` and [[fillDown]]",
        pace: 6,
    },
    {
        task: "In `G2`, show North's share of the total in `F6`. Fill it down to `G5`.",
        goal: {
            kind: "checks",
            checks: [
                {
                    kind: "value",
                    cells: "G2:G5",
                    expect: { formula: "=F2/$F$6" },
                    formula: true,
                    changes: [{ set: { E2: 20000 }, label: "North's Q4 changed to $20,000.00" }],
                },
            ],
        },
        keys: "`=F2/$F$6`, then Shift+↓ to `G5` and [[fillDown]]",
        pace: 7,
    },
    {
        task: "Show the shares as percentages.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "G2:G5", number: "percent" }] },
        keys: "Select `G2:G5`, then [[percent]]",
        pace: 2.5,
    },
];

const run: RunStep = {
    format: "run",
    title: "Summarise the week",
    task: "Total the year by quarter and region, then work out each region's share. The timer starts on your first key.",
    concept:
        "Each task ticks off as soon as the sheet matches, and the next one shows. Restart the run to try for a faster time.",
    tasks: TASKS,
    record: "keyboard/run-build-a-summary",
    sheet: QUARTERS,
    start: "B6",
    layout: "split",
    // Every task's end state, so the run can also be checked without the timer.
    checks: TASKS.flatMap((t) => (t.goal.kind === "checks" ? t.goal.checks : [])),
    solution: [
        { do: "select", range: "B6" },
        { do: "keys", shortcut: "autoSum" },
        { do: "press", key: "Enter" },
        { do: "select", range: "B6:E6" },
        { do: "keys", shortcut: "fillRight" },
        { do: "enter", cell: "F2", text: "=SUM(B2:E2)" },
        { do: "select", range: "F2:F6" },
        { do: "keys", shortcut: "fillDown" },
        { do: "enter", cell: "G2", text: "=F2/$F$6" },
        { do: "select", range: "G2:G5" },
        { do: "keys", shortcut: "fillDown" },
        { do: "keys", shortcut: "percent" },
    ],
};

export default defineExercise({
    slug: "run-build-a-summary",
    title: "Run: Build a summary",
    description: "A timed run that totals a year by region and works out each share.",
    level: "stretch",
    minutes: 7,
    icon: "sigma",
    access: "pro",
    format: "run",
    steps: [run],
});
