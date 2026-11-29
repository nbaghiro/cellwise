import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { ORDER_ROWS, ordersSheet } from "./orders";
import type { OrderRow } from "./orders";

const byAmount: readonly OrderRow[] = [...ORDER_ROWS].sort((a, b) => b[4] - a[4]);

const largest: PredictStep = {
    format: "predict",
    title: "Largest first",
    task: "This is the orders table as it was exported. You sort it by Amount, largest to smallest.",
    concept:
        "Click any cell in the table, then Data > Sort. Excel selects the whole table, keeps the header row in place and moves each row as one piece.",
    sheet: ordersSheet(),
    question: "Which order moves up to row 2?",
    options: ["SO-1041", "SO-1043", "SO-1045", "SO-1050"],
    answer: 1,
    explain:
        "SO-1043 is the largest order at $2,140.00, so it goes to the top. Its region, rep and product move with it, because Sort moves whole rows.",
    solution: [{ do: "press", key: "2" }],
};

const topThree: GuidedStep = {
    format: "guided",
    title: "Total the top three",
    task: "The table is now sorted by Amount, largest first. In `G2`, add up the three largest orders.",
    concept:
        "After a sort, the rows you care about sit together at the top, so a short range covers them.",
    sheet: ordersSheet(byAmount, {
        cells: { G1: "Top three" },
        headers: ["A1:E1", "G1"],
        formats: { G2: { number: "currency" } },
        widths: { A: 90, B: 80, C: 70, D: 90, E: 90, G: 100 },
        start: "G2",
    }),
    start: "G2",
    cells: ["G2"],
    hints: [
        "The three largest orders are now in rows 2 to 4.",
        "Add up `E2:E4`.",
        "`=SUM(E2:E4)` in `G2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2",
            expect: { formula: "=SUM(E2:E4)" },
            formula: true,
            changes: [{ set: { E3: 1900 }, label: "SO-1045 changed to $1,900.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should add the first three amounts, `E2:E4`, which come to {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "The top three come to $5,505.00.",
        detail: "That's more than half of all ten orders.",
    },
    solution: [{ do: "enter", cell: "G2", text: "=SUM(E2:E4)" }],
};

const twoLevels: PredictStep = {
    format: "predict",
    title: "Sort by two columns",
    task: "Back to the export. In the Sort box you add two levels: Region from A to Z, then Amount from largest to smallest.",
    concept:
        "Excel sorts by the first level. The second level only decides the order of rows that tie on the first, here the orders in the same region.",
    sheet: ordersSheet(),
    question: "Which order ends up in row 2?",
    options: ["SO-1042", "SO-1043", "SO-1045", "SO-1049"],
    answer: 2,
    explain:
        "East comes first from A to Z, and SO-1045 is East's largest order at $1,875.00. SO-1043 is larger, but it's in South, so the first level puts it further down.",
    solution: [{ do: "press", key: "3" }],
};

const oneColumn: ChoiceStep = {
    format: "choice",
    title: "Sort one column on its own",
    cols: 1,
    task: "You select only column `E` and sort it from largest to smallest. Excel asks whether to expand the selection, and you pick **Continue with the current selection**.",
    question: "What happens to the table?",
    options: [
        {
            label: "The amounts are sorted, but each one now sits next to a different order",
            why: "Only column E moved. The order numbers, regions and reps stayed where they were.",
        },
        {
            label: "Whole rows move, the same as sorting the table",
            why: "That's what Expand the selection does. Continue sorts only what you selected.",
        },
        {
            label: "Excel refuses, because the column is part of a table",
            why: "Excel lets you do it. That's why it asks first.",
        },
    ],
    answer: 0,
    explain:
        "The amounts are now attached to the wrong orders, and nothing on the sheet shows it. Press [[undo]] straight away, then sort again with one cell selected so Excel picks up the whole table.",
    hints: [
        "Think about which cells Excel was allowed to move.",
        "Only the selected column changes. The columns beside it stay put.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "sort",
    title: "Sort",
    description: "Sort by several columns.",
    level: "starter",
    minutes: 6,
    icon: "arrow-down-a-z",
    access: "free",
    format: "guided",
    steps: [largest, topThree, twoLevels, oneColumn],
});
