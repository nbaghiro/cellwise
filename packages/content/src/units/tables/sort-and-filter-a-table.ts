import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** The Sales table filtered to orders over $500, with rows 2, 4 and 7 hidden. */
const FILTERED: SheetSpec = {
    rows: 9,
    cols: 7,
    cells: {
        A1: "Order",
        B1: "Region",
        C1: "Rep",
        D1: "Amount",
        A2: "SO-1041",
        B2: "North",
        C2: "Ana",
        D2: 420,
        A3: "SO-1042",
        B3: "South",
        C3: "Ben",
        D3: 1280,
        A4: "SO-1043",
        B4: "East",
        C4: "Chen",
        D4: 315,
        A5: "SO-1044",
        B5: "North",
        C5: "Dee",
        D5: 760,
        A6: "SO-1045",
        B6: "West",
        C6: "Ana",
        D6: 2140,
        A7: "SO-1046",
        B7: "South",
        C7: "Ben",
        D7: 95,
        A8: "Total",
        D8: "=SUBTOTAL(109,[Amount])",
        F2: "All orders",
        F3: "Shown",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => [`D${R(r)}`, cur])),
        A8: { bold: true },
        G2: cur,
    },
    tables: [{ name: "Sales", range: "A1:D8", totals: true }],
    hidden: { Sheet1: [2, 4, 7] },
    features: {
        filter: {
            Sheet1: {
                range: "A1:D7",
                columns: { D: { condition: { operator: "greater", value: 500 } } },
            },
        },
    },
    widths: { A: 86, B: 76, C: 70, D: 96, F: 90, G: 100 },
    locked: ["A1:D8", "F2:G2", "F3"],
    headers: ["A1:D1"],
    start: "G2",
};

const hiddenSum: PredictStep = {
    format: "predict",
    title: "A filter and a SUM",
    task: "The Amount filter shows orders over $500, so rows 2, 4 and 7 are hidden. The total row in `D8` shows $4,180.00.",
    sheet: FILTERED,
    question: "`G2` holds `=SUM(Sales[Amount])`. What does it show?",
    answer: 5010,
    answerFormat: cur,
    reveal: [["G2", "=SUM(Sales[Amount])"]],
    explain:
        "SUM adds every row in the column, hidden or not, so it shows $5,010.00. The total row uses SUBTOTAL and counts only what the filter shows.",
    solution: [{ do: "type", text: "5010" }],
};

const shown: GuidedStep = {
    format: "guided",
    title: "Count what the filter shows",
    task: "In `G3`, count the orders the filter shows. Use SUBTOTAL with code 103 on the Order column.",
    concept:
        "SUBTOTAL's codes from 101 leave out hidden rows: 101 averages, 103 counts filled cells and 109 sums. `=SUBTOTAL(103,Sales[Order])` counts the visible orders.",
    sheet: "keep",
    start: "G3",
    cells: ["G3"],
    hints: ["103 is the code that counts filled cells.", "`=SUBTOTAL(103,Sales[Order])` in `G3`."],
    checks: [
        {
            kind: "value",
            cells: "G3",
            expect: { formula: "=SUBTOTAL(103,Sales[Order])" },
            formula: true,
            messages: {
                wrong: {
                    lead: "`G3` shows {value}.",
                    detail: "Three orders are showing. A COUNTA counts the hidden ones too.",
                },
            },
        },
        {
            kind: "formula",
            cells: "G3",
            functions: ["SUBTOTAL"],
            calculates: true,
            messages: {
                function: {
                    lead: "`G3` doesn't use SUBTOTAL.",
                    detail: "Only SUBTOTAL and AGGREGATE leave out the rows a filter hides.",
                },
            },
        },
    ],
    pass: {
        lead: "Three orders are showing.",
        detail: "Clear the filter and `G3` would count all six.",
    },
    solution: [{ do: "enter", cell: "G3", text: "=SUBTOTAL(103,Sales[Order])" }],
};

const sorted: ChoiceStep = {
    format: "choice",
    title: "Sort keeps rows together",
    cols: 1,
    task: "You clear the filter and sort the table by Region, A to Z, from the arrow on the Region header.",
    question: "What happens to each order's amount?",
    options: [
        {
            label: "It moves with its order, because a table sorts whole rows",
            why: "Right. Each row moves as one record.",
        },
        {
            label: "It stays where it was, and only the regions move",
            why: "A table always sorts whole rows, so each order keeps its rep and amount.",
        },
        {
            label: "The amounts are sorted too, smallest first",
            why: "Only the column you sort by decides the order. The rest of each row comes along with it.",
        },
    ],
    answer: 0,
    explain:
        "Sorting a table moves whole rows, so nothing gets out of line. For more than one sort key, use Data, then Sort.",
    hints: [
        "Think about what would happen to the data if only one column moved.",
        "A table treats each row as one record.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "sort-and-filter-a-table",
    title: "Sort and filter a table",
    description: "What a filter hides, what still counts and how sorting moves rows.",
    level: "stretch",
    minutes: 5,
    icon: "list-filter",
    access: "pro",
    format: "guided",
    sheet: FILTERED,
    steps: [hiddenSum, shown, sorted],
});
