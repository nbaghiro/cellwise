import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const date = { number: "date" } as const;

const PLAN: SheetSpec = {
    rows: 10,
    cols: 7,
    cells: {
        A1: "#",
        B1: "Task",
        B2: "Book the venue",
        B3: "Send invitations",
        B4: "Order catering",
        B5: "Confirm speakers",
        B6: "Print badges",
        B7: "Brief volunteers",
        B8: "Set up the room",
        B9: "Send thank-yous",
        D1: "Check-in",
        F1: "First check-in",
        G1: 46027,
    },
    formats: { ...formatCells(["D"], rowsFrom(2, 7), date), G1: date },
    widths: { A: 50, B: 140, D: 100, F: 110, G: 100 },
    headers: ["A1:B1", "D1", "F1"],
    locked: ["A1", "B1:B9", "D1", "F1"],
    start: "A2",
};

const number: GuidedStep = {
    format: "guided",
    title: "Number the tasks",
    task: "In `A2`, number the eight tasks from 1 to 8 with one formula.",
    concept:
        "`=SEQUENCE(8)` returns the numbers 1 to 8 down a column. Delete a task and the numbers stay in order, which typed numbers don't.",
    start: "A2",
    cells: ["A2"],
    hints: [
        "SEQUENCE's first argument is how many rows to fill.",
        "There are eight tasks.",
        "`=SEQUENCE(8)` in `A2`.",
    ],
    checks: [
        { kind: "formula", cells: "A2", functions: ["SEQUENCE"] },
        {
            kind: "value",
            cells: "A2:A9",
            expect: [1, 2, 3, 4, 5, 6, 7, 8],
            messages: spillMessages("A2"),
        },
    ],
    pass: {
        lead: "1 to 8.",
        detail: "`=SEQUENCE(ROWS(B2:B9))` would count the tasks for you.",
    },
    solution: [{ do: "enter", cell: "A2", text: "=SEQUENCE(8)" }],
};

const weekly: GuidedStep = {
    format: "guided",
    title: "Weekly dates",
    task: "In `D2`, list six weekly check-in dates, starting from the date in `G1`.",
    concept:
        "SEQUENCE takes rows, columns, a start and a step. Dates are numbers, so `=SEQUENCE(6,1,G1,7)` starts at `G1` and adds 7 days each row.",
    sheet: "keep",
    start: "D2",
    cells: ["D2"],
    hints: [
        "You need 6 rows and 1 column, starting at `G1`.",
        "The step is 7, one week in days.",
        "`=SEQUENCE(6,1,G1,7)` in `D2`.",
    ],
    checks: [
        { kind: "formula", cells: "D2", functions: ["SEQUENCE"] },
        {
            kind: "value",
            cells: "D2:D7",
            expect: spilled("=SEQUENCE(6,1,$G$1,7)", 6),
            formula: true,
            changes: [
                {
                    set: { G1: 46041 },
                    label: "the first check-in moved to 19 January 2026",
                    tip: "Read the start date from `G1` instead of typing it in.",
                },
            ],
            messages: spillMessages("D2", "It should be {expected}. Start at `G1` and step by 7."),
        },
    ],
    pass: { lead: "Six Mondays, a week apart." },
    solution: [{ do: "enter", cell: "D2", text: "=SEQUENCE(6,1,G1,7)" }],
};

const TABLE: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: { A1: "×" },
    headers: ["A1"],
    locked: ["A1"],
    start: "B1",
};

const grid: GuidedStep = {
    format: "guided",
    title: "A times table",
    task: "Fill `B1:F1` with 1 to 5, fill `A2:A6` with 1 to 5, then put their products in `B2:F6` with one formula.",
    concept:
        "`=SEQUENCE(1,5)` runs across a row. Multiply a column of numbers by a row of numbers and Excel pairs every row with every column: `=A2#*B1#` fills the whole grid.",
    sheet: TABLE,
    start: "B1",
    cells: ["B1", "A2", "B2"],
    hints: [
        "`=SEQUENCE(1,5)` in `B1` and `=SEQUENCE(5)` in `A2`.",
        "Multiply the two spills with their # references.",
        "`=SEQUENCE(1,5)` in `B1`, `=SEQUENCE(5)` in `A2`, then `=A2#*B1#` in `B2`.",
    ],
    checks: [
        { kind: "value", cells: "B1:F1", expect: [1, 2, 3, 4, 5], messages: spillMessages("B1") },
        { kind: "value", cells: "A2:A6", expect: [1, 2, 3, 4, 5], messages: spillMessages("A2") },
        { kind: "formula", cells: "B1", functions: ["SEQUENCE"] },
        { kind: "formula", cells: "A2", functions: ["SEQUENCE"] },
        {
            kind: "value",
            cells: "B2:F6",
            expect: [1, 2, 3, 4, 5].flatMap((r) => [1, 2, 3, 4, 5].map((c) => r * c)),
            messages: spillMessages("B2"),
        },
        {
            kind: "formula",
            cells: "B2",
            banned: [
                {
                    pattern: "^[^:#]*$",
                    message: {
                        lead: "`B2` works out one product.",
                        detail: "Multiply the whole column by the whole row: `A2#*B1#`.",
                    },
                },
            ],
        },
    ],
    pass: { lead: "25 products from one formula.", detail: "`F6` shows 25." },
    solution: [
        { do: "enter", cell: "B1", text: "=SEQUENCE(1,5)" },
        { do: "enter", cell: "A2", text: "=SEQUENCE(5)" },
        { do: "enter", cell: "B2", text: "=A2#*B1#" },
    ],
};

export default defineExercise({
    slug: "sequence",
    title: "SEQUENCE",
    description: "Generate numbers, dates and grids.",
    level: "core",
    minutes: 6,
    icon: "arrow-down-0-1",
    access: "pro",
    format: "guided",
    sheet: PLAN,
    steps: [number, weekly, grid],
});
