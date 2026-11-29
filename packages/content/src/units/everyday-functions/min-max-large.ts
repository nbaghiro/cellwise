import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** A month's sales by rep, with a small summary beside it. */
const REPS: SheetSpec = {
    rows: 10,
    cols: 5,
    cells: {
        A1: "Rep",
        B1: "Sales",
        A2: "Ana",
        B2: 12400,
        A3: "Ben",
        B3: 9800,
        A4: "Chloe",
        B4: 15000,
        A5: "Dev",
        B5: 7200,
        A6: "Elif",
        B6: 13900,
        A7: "Femi",
        B7: 11250,
        A8: "Gus",
        B8: 8650,
        A9: "Hana",
        B9: 14300,
        D1: "Highest",
        D2: "Lowest",
        D3: "Second highest",
        D4: "Second lowest",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9].map((r) => [`B${R(r)}`, cur])),
        ...Object.fromEntries([1, 2, 3, 4].map((r) => [`E${R(r)}`, cur])),
    },
    widths: { B: 100, D: 130, E: 100 },
    locked: ["A1:B9", "D1:D4"],
    headers: ["A1:B1"],
    start: "E1",
};

const extremes: GuidedStep = {
    format: "guided",
    title: "Highest and lowest",
    task: "In `E1`, show the highest sales figure. In `E2`, show the lowest.",
    concept: "**MAX** returns the largest number in a range and **MIN** the smallest.",
    start: "E1",
    cells: ["E1", "E2"],
    hints: [
        "Both take the same range, `B2:B9`.",
        "`=MAX(B2:B9)` goes in `E1`. What goes in `E2`?",
        "`=MAX(B2:B9)` in `E1` and `=MIN(B2:B9)` in `E2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E1",
            expect: { formula: "=MAX(B2:B9)" },
            formula: true,
            changes: [{ set: { B7: 16000 }, label: "Femi's sales changed to $16,000.00" }],
            messages: {
                wrong: { lead: "`E1` shows {value}.", detail: "Use MAX on `B2:B9`." },
            },
        },
        {
            kind: "value",
            cells: "E2",
            expect: { formula: "=MIN(B2:B9)" },
            formula: true,
            changes: [{ set: { B3: 6000 }, label: "Ben's sales changed to $6,000.00" }],
            messages: {
                wrong: { lead: "`E2` shows {value}.", detail: "Use MIN on `B2:B9`." },
            },
        },
    ],
    pass: { lead: "Chloe sold the most and Dev the least." },
    solution: [
        { do: "enter", cell: "E1", text: "=MAX(B2:B9)" },
        { do: "enter", cell: "E2", text: "=MIN(B2:B9)" },
    ],
};

const second: PredictStep = {
    format: "predict",
    title: "The runner-up",
    task: "**LARGE** takes a range and a position. Read the formula before it runs.",
    sheet: "keep",
    start: "E3",
    question: "`E3` will hold `=LARGE(B2:B9,2)`. What does it show?",
    options: ["$15,000.00", "$14,300.00", "$13,900.00", "$9,800.00"],
    answer: 1,
    reveal: [["E3", "=LARGE(B2:B9,2)"]],
    explain:
        "LARGE with 2 returns the second largest value, Hana's $14,300.00. `LARGE(B2:B9,1)` gives the same as MAX.",
    solution: [{ do: "press", key: "2" }],
};

const secondLowest: GuidedStep = {
    format: "guided",
    title: "Second from the bottom",
    task: "In `E4`, show the second lowest sales figure.",
    concept: "**SMALL** works like LARGE from the other end: `SMALL(range,1)` is the same as MIN.",
    sheet: "keep",
    start: "E4",
    cells: ["E4"],
    hints: [
        "Use SMALL with the position you want.",
        "The range is `B2:B9` and the position is 2.",
        "`=SMALL(B2:B9,2)` in `E4`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E4",
            expect: { formula: "=SMALL(B2:B9,2)" },
            formula: true,
            changes: [{ set: { B9: 8000 }, label: "Hana's sales changed to $8,000.00" }],
            messages: {
                wrong: {
                    lead: "`E4` shows {value}.",
                    detail: "It should be {expected}. Use SMALL with 2 as the second argument.",
                },
            },
        },
    ],
    pass: { lead: "Gus is second from the bottom with $8,650.00." },
    solution: [{ do: "enter", cell: "E4", text: "=SMALL(B2:B9,2)" }],
};

export default defineExercise({
    slug: "min-max-large",
    title: "MIN, MAX, LARGE",
    description: "Find the top and bottom values.",
    level: "starter",
    minutes: 6,
    icon: "arrow-up-down",
    access: "pro",
    format: "guided",
    sheet: REPS,
    steps: [extremes, second, secondLowest],
});
