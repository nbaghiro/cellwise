import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** A shop's week of takings, closed on Wednesday. */
const WEEK: SheetSpec = {
    rows: 12,
    cols: 3,
    cells: {
        A1: "Day",
        B1: "Sales",
        A2: "Mon",
        B2: 420,
        A3: "Tue",
        B3: 385,
        A4: "Wed",
        B4: "Closed",
        A5: "Thu",
        B5: 510,
        A6: "Fri",
        B6: 640,
        A7: "Sat",
        B7: 905,
        A8: "Sun",
        B8: 730,
        A10: "Total",
        A11: "Average",
        A12: "Days open",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 10, 11].map((r) => [`B${R(r)}`, cur])),
        A10: { bold: true },
    },
    widths: { A: 100, B: 100 },
    locked: ["A1:B8", "A10:A12"],
    headers: ["A1:B1"],
    start: "B10",
};

const total: GuidedStep = {
    format: "guided",
    title: "Total the week",
    task: "In `B10`, add up the week's sales with SUM.",
    concept:
        "**SUM** adds every number in a range. `=SUM(B2:B8)` covers Monday to Sunday, and text such as Closed is left out.",
    start: "B10",
    cells: ["B10"],
    hints: [
        "Type `=SUM(` and then the range from Monday to Sunday.",
        "The range is `B2:B8`. Close the bracket and press Enter.",
        "`=SUM(B2:B8)` in `B10`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "B10",
            functions: ["SUM"],
            messages: {
                function: {
                    lead: "`B10` adds the cells one by one.",
                    detail: "That works, but it breaks when a row is added. Use `=SUM(B2:B8)`.",
                },
            },
        },
        {
            kind: "value",
            cells: "B10",
            expect: { formula: "=SUM(B2:B8)" },
            formula: true,
            changes: [{ set: { B5: 600 }, label: "Thursday's sales changed to $600.00" }],
            messages: {
                wrong: {
                    lead: "`B10` shows {value}.",
                    detail: "The range should run from `B2` to `B8`.",
                },
            },
        },
    ],
    pass: { lead: "The week took $3,590.00.", detail: "SUM skipped Wednesday's Closed." },
    solution: [{ do: "enter", cell: "B10", text: "=SUM(B2:B8)" }],
};

const average: GuidedStep = {
    format: "guided",
    title: "An average day",
    task: "In `B11`, work out the average daily sales with AVERAGE.",
    concept:
        "**AVERAGE** adds the numbers in a range and divides by how many numbers there are. Like SUM, it leaves text out.",
    sheet: "keep",
    start: "B11",
    cells: ["B11"],
    hints: [
        "AVERAGE takes the same range as the SUM in `B10`.",
        "Type `=AVERAGE(B2:B8)`.",
        "`=AVERAGE(B2:B8)` in `B11`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B11",
            expect: { formula: "=AVERAGE(B2:B8)" },
            formula: true,
            changes: [
                {
                    set: { B4: 300 },
                    label: "the shop opened on Wednesday and took $300.00",
                    tip: "Dividing by 6 only works while Wednesday is closed. AVERAGE counts the days for you.",
                },
            ],
            messages: {
                wrong: {
                    lead: "`B11` shows {value}.",
                    detail: "Average the range `B2:B8`. The answer is {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "$598.33 a day.",
        detail: "AVERAGE divided by the six days with sales, not seven.",
    },
    solution: [{ do: "enter", cell: "B11", text: "=AVERAGE(B2:B8)" }],
};

const count: PredictStep = {
    format: "predict",
    title: "What COUNT counts",
    task: "The last row counts the days the shop was open. Read the formula before it runs.",
    sheet: "keep",
    start: "B12",
    question: "`B12` will hold `=COUNT(B2:B8)`. What does it show?",
    options: ["7", "6", "1", "#VALUE!"],
    answer: 1,
    reveal: [["B12", "=COUNT(B2:B8)"]],
    explain:
        "COUNT counts the cells that hold numbers. Wednesday holds the text Closed, so it's left out. COUNTA counts every cell that isn't empty and would show 7.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "sum-average-count",
    title: "SUM, AVERAGE, COUNT",
    description: "The three you'll use every day.",
    level: "starter",
    minutes: 5,
    icon: "sigma",
    access: "free",
    format: "guided",
    sheet: WEEK,
    steps: [total, average, count],
});
