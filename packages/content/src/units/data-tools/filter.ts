import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { cur, ordersSheet } from "./orders";

const SHEET = ordersSheet(undefined, {
    cells: { D13: "Showing", D14: "Orders" },
    formats: { E13: cur, D13: { bold: true }, D14: { bold: true } },
    locked: ["A1:E11", "D13:D14"],
    start: "E13",
});

const visible: GuidedStep = {
    format: "guided",
    title: "A total that follows the filter",
    task: "In `E13`, total the amounts with SUBTOTAL, so the total covers only the rows a filter leaves showing.",
    concept:
        "[[toggleFilter]] adds a filter button to each header. `SUM` adds every row, hidden or not. `=SUBTOTAL(109,E2:E11)` adds only the rows you can see.",
    keys: [
        ["Turn filters on or off", "[[toggleFilter]]"],
        ["Confirm", "Enter"],
    ],
    start: "E13",
    cells: ["E13"],
    hints: [
        "SUBTOTAL takes a function number first, then the range.",
        "109 means sum, leaving out hidden rows.",
        "`=SUBTOTAL(109,E2:E11)` in `E13`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "E13",
            functions: ["SUBTOTAL"],
            messages: {
                function: {
                    lead: "{cell} adds the amounts without SUBTOTAL.",
                    detail: "SUM would keep counting rows the filter hides. Use `=SUBTOTAL(109,E2:E11)`.",
                },
            },
        },
        {
            kind: "value",
            cells: "E13",
            expect: { formula: "=SUBTOTAL(109,E2:E11)" },
            formula: true,
            changes: [{ set: { E2: 1300 }, label: "SO-1041 changed to $1,300.00" }],
        },
    ],
    pass: {
        lead: "All ten orders come to $9,195.00.",
        detail: "With nothing filtered, SUBTOTAL and SUM agree.",
    },
    solution: [{ do: "enter", cell: "E13", text: "=SUBTOTAL(109,E2:E11)" }],
};

const count: GuidedStep = {
    format: "guided",
    title: "Count what's showing",
    task: "In `E14`, count the orders showing, using SUBTOTAL on the order numbers in `A2:A11`.",
    concept:
        "103 counts cells that aren't empty, leaving out hidden rows, the way `COUNTA` would on the visible rows alone.",
    sheet: "keep",
    start: "E14",
    cells: ["E14"],
    hints: [
        "The same function as `E13`, with a different number and range.",
        "103 counts non-empty cells. Point it at `A2:A11`.",
        "`=SUBTOTAL(103,A2:A11)` in `E14`.",
    ],
    checks: [
        { kind: "formula", cells: "E14", functions: ["SUBTOTAL"] },
        {
            kind: "value",
            cells: "E14",
            expect: { formula: "=SUBTOTAL(103,A2:A11)" },
            formula: true,
            changes: [{ set: { A3: "" }, label: "SO-1042 was cleared" }],
        },
    ],
    pass: { lead: "Ten orders showing." },
    solution: [{ do: "enter", cell: "E14", text: "=SUBTOTAL(103,A2:A11)" }],
};

const north: PredictStep = {
    format: "predict",
    title: "Filter to one region",
    task: "You open the Region filter and leave only **North** ticked. Rows for the other regions are hidden, not deleted.",
    sheet: SHEET,
    question: "What does `E13`, holding `=SUBTOTAL(109,E2:E11)`, show now?",
    answer: 3190,
    answerFormat: cur,
    explain:
        "Three North orders are showing: $1,280.00, $420.00 and $1,490.00, which come to $3,190.00. A `SUM` over the same range would still show $9,195.00.",
    solution: [{ do: "type", text: "3190" }],
};

const twoFilters: ChoiceStep = {
    format: "choice",
    title: "Two filters at once",
    cols: 1,
    task: "Region is still filtered to North. Now you filter Product to **Laptop** as well.",
    question: "Which rows show?",
    options: [
        {
            label: "North orders for laptops only",
            why: "Each filter hides more rows, so a row shows only when it passes both.",
        },
        {
            label: "Every North order and every laptop order",
            why: "Filters on different columns don't add rows back. Each one narrows what the last one left.",
        },
        {
            label: "Laptop orders from every region",
            why: "The Region filter stays on until you clear it.",
        },
    ],
    answer: 0,
    explain:
        "Two of the North orders are laptops, SO-1041 and SO-1050. To start again, use Data > Clear, or press [[toggleFilter]] twice to remove the filters and add them back.",
    hints: ["Does the second filter replace the first?", "A row has to pass every filter to show."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "filter",
    title: "Filter",
    description: "Show only the rows you need.",
    level: "starter",
    minutes: 6,
    icon: "list-filter",
    access: "pro",
    format: "guided",
    sheet: SHEET,
    steps: [visible, count, north, twoFilters],
});
