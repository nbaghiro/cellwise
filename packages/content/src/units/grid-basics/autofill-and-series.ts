import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const date = { number: "date" } as const;
const rows = [2, 3, 4, 5, 6, 7, 8, 9];

const PLANNER: SheetSpec = {
    rows: 10,
    cols: 4,
    cells: {
        A1: "Month",
        B1: "Week",
        C1: "Target",
        D1: "Stock check",
        A2: "Jan",
        D2: "2026-01-05",
    },
    formats: {
        ...Object.fromEntries(rows.map((r) => [`C${String(r)}`, cur])),
        ...Object.fromEntries(rows.map((r) => [`D${String(r)}`, date])),
    },
    widths: { A: 80, B: 70, C: 90, D: 120 },
    locked: ["A1:D1", "A2", "D2"],
    headers: ["A1:D1"],
    start: "A2",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

const months: GuidedStep = {
    format: "guided",
    title: "Fill the months",
    task: "`A2` says **Jan**. Fill down to `A7` so the column runs from Jan to Jun.",
    concept:
        "The small square at the bottom right of the selection is the fill handle. Drag it and Excel continues any pattern it knows, such as months, weekdays and quarters, instead of copying the same value.",
    keys: [["Fill handle", "Drag the square at the corner of the selection"]],
    start: "A2",
    cells: ["A3", "A4", "A5", "A6", "A7"],
    hints: [
        "You only need to type Jan. Excel knows what comes next.",
        "Select `A2` and drag the fill handle down to row 7.",
        "Drag the fill handle from `A2` to `A7`, or type Feb to Jun in `A3:A7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "A2:A7",
            expect: MONTHS,
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Drag the fill handle from `A2` down to `A7`.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. If every cell says Jan, the fill copied instead of continuing the months.",
                },
            },
        },
    ],
    pass: { lead: "Six months from one entry." },
    solution: MONTHS.slice(1).map((m, i) => ({
        do: "enter" as const,
        cell: `A${String(i + 3)}`,
        text: m,
    })),
};

const numbers: GuidedStep = {
    format: "guided",
    title: "Show it the pattern",
    task: "Number the weeks 1 to 6 in `B2:B7`.",
    concept:
        "From a single number the fill handle copies it. Give it two, 1 and 2, select both and drag: Excel works out the step between them and carries on.",
    sheet: "keep",
    start: "B2",
    cells: ["B2", "B3", "B4", "B5", "B6", "B7"],
    hints: [
        "Type the first two numbers so Excel can see the step.",
        "Type 1 in `B2` and 2 in `B3`, select both, then drag the fill handle to `B7`.",
        "`B2:B7` should read 1, 2, 3, 4, 5 and 6.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B7",
            expect: [1, 2, 3, 4, 5, 6],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Type 1 and 2, select both and drag the fill handle to `B7`.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. With only one number selected, the fill handle copies it.",
                },
            },
        },
    ],
    pass: { lead: "Weeks 1 to 6." },
    solution: [1, 2, 3, 4, 5, 6].map((n) => ({
        do: "enter" as const,
        cell: `B${String(n + 1)}`,
        text: String(n),
    })),
};

const TARGETS = [500, 750, 1000, 1250, 1500, 1750];

const step: GuidedStep = {
    format: "guided",
    title: "Set the step value",
    task: "Targets start at $500.00 in `C2` and go up by $250.00 a month. Fill `C2:C7`.",
    concept:
        "Fill, then Series on the Home tab asks for the step value: how much each cell adds to the one before. Select `C2:C7` with 500 in `C2`, choose Columns, type 250 as the step and press OK.",
    keys: [["Fill Series", "Home, Fill, Series"]],
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7"],
    hints: [
        "Type the first target, then let a series add 250 each time.",
        "Type 500 in `C2`, select `C2:C7` and use Fill, Series with a step value of 250.",
        "`C2:C7` should read 500, 750, 1,000, 1,250, 1,500 and 1,750.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C7",
            expect: TARGETS,
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Start with 500 in `C2` and fill the series down to `C7`.",
                },
                wrong: { lead: "{cell} shows {value}.", detail: "It should be {expected}." },
            },
        },
    ],
    pass: { lead: "Six targets, $250.00 apart." },
    solution: TARGETS.map((n, i) => ({
        do: "enter" as const,
        cell: `C${String(i + 2)}`,
        text: String(n),
    })),
};

const CHECKS = [
    "2026-01-05",
    "2026-01-12",
    "2026-01-19",
    "2026-01-26",
    "2026-02-02",
    "2026-02-09",
    "2026-02-16",
    "2026-02-23",
];

const stop: PredictStep = {
    format: "predict",
    title: "Where a series stops",
    task: "Stock checks are every 7 days from 5 Jan 2026. In the Series box you give a step value of 7 and a stop value of 28 Feb 2026, with nothing selected below `D2`.",
    sheet: "keep",
    start: "D2",
    question: "What's the last date the series writes?",
    options: ["23 Feb 2026", "28 Feb 2026", "2 Mar 2026", "26 Feb 2026"],
    answer: 0,
    reveal: CHECKS.slice(1).map((d, i) => [`D${String(i + 3)}`, d] as const),
    explain:
        "A series stops at the last value that doesn't go past the stop value. 23 Feb plus 7 days is 2 Mar, which is past 28 Feb, so it ends on 23 Feb. The stop value means you don't need to select how far to fill.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "autofill-and-series",
    title: "AutoFill and series",
    description: "Fill months, weekdays and number patterns.",
    level: "core",
    minutes: 6,
    icon: "arrow-down-to-line",
    access: "free",
    format: "guided",
    sheet: PLANNER,
    steps: [months, numbers, step, stop],
});
