import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const PRICES: Readonly<Record<string, CellInput>> = {
    A1: "SKU",
    B1: "Item",
    C1: "Price",
    A2: "P-101",
    B2: "Notebook",
    C2: 4.5,
    A3: "P-102",
    B3: "Pens",
    C3: 1.2,
    A4: "P-103",
    B4: "Stapler",
    C4: 8,
    A5: "P-104",
    B5: "Folders",
    C5: 2.75,
    A6: "P-105",
    B6: "Tape",
    C6: 3.1,
};

/** A price list on the left and an order to price on the right. */
const ORDER: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: {
        ...PRICES,
        E1: "Order SKU",
        F1: "Price",
        E2: "P-104",
        E3: "P-101",
        E4: "P-105",
        E5: "P-103",
    },
    formats: Object.fromEntries(
        ["C2", "C3", "C4", "C5", "C6", "F2", "F3", "F4", "F5"].map((a) => [a, cur]),
    ),
    widths: { B: 96, E: 100 },
    locked: ["A1:C6", "E1:F1", "E2:E5"],
    headers: ["A1:C1", "E1:F1"],
    start: "F2",
};

const lookup: GuidedStep = {
    format: "guided",
    title: "Look up one price",
    task: "In `F2`, use VLOOKUP to find the price of the SKU in `E2`.",
    concept:
        "VLOOKUP looks down the first column of a table and returns a value from the same row. It takes what to look for, the table, which column to bring back counted from the left, and **FALSE** for an exact match: `=VLOOKUP(E2, A2:C6, 3, FALSE)`.",
    start: "F2",
    cells: ["F2"],
    hints: [
        "Start with `=VLOOKUP(` and click `E2` for the first argument.",
        "The table is `A2:C6`. The price is in its third column, so the column number is 3.",
        "`=VLOOKUP(E2, A2:C6, 3, FALSE)`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            functions: ["VLOOKUP"],
            messages: {
                empty: { lead: "`F2` is still empty.", detail: "Type `=VLOOKUP(` to start." },
                function: {
                    lead: "`F2` doesn't use VLOOKUP.",
                    detail: "This step is about VLOOKUP. The other lookups come later in the unit.",
                },
            },
        },
        {
            kind: "value",
            cells: "F2",
            expect: { formula: "=VLOOKUP(E2,A2:C6,3,FALSE)" },
            formula: true,
            changes: [
                { set: { E2: "P-102" }, label: "the SKU in E2 changed to P-102" },
                { set: { C5: 3 }, label: "the price of P-104 changed to $3.00" },
            ],
            messages: {
                typed: {
                    lead: "`F2` holds a typed value.",
                    detail: "Write a formula that reads `E2`, so the price follows the order.",
                },
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: "If that's the item name, the column number should be 3, not 2. The price is the table's third column.",
                },
                stale: {
                    lead: "Right price, but it doesn't follow the order.",
                    detail: "When {label}, `F2` stayed the same. Point at `E2` rather than typing the SKU.",
                },
            },
        },
    ],
    pass: {
        lead: "Folders cost $2.75.",
        detail: "Change the price in `C5` and `F2` follows it.",
    },
    solution: [{ do: "enter", cell: "F2", text: "=VLOOKUP(E2,A2:C6,3,FALSE)" }],
};

const column: PredictStep = {
    format: "predict",
    title: "Count the columns",
    task: "The column number counts from the left edge of the table, not from column A of the sheet.",
    sheet: "keep",
    start: "F2",
    question: 'What does `=VLOOKUP("P-103", A2:C6, 2, FALSE)` return?',
    options: ["Stapler", "$8.00", "P-103", "#N/A"],
    answer: 0,
    explain:
        "P-103 is in the table's fourth row, and column 2 of the table is Item, so VLOOKUP returns Stapler.",
    solution: [{ do: "press", key: "1" }],
};

const fill: GuidedStep = {
    format: "guided",
    title: "Price the whole order",
    task: "Lock the table with $ in `F2`, then fill the lookup down to `F5`.",
    concept:
        "Filled down, `A2:C6` would slide to `A3:C7`, `A4:C8` and so on, and the top of the price list would drop out. `$A$2:$C$6` stays put. Put the cursor on the range and press [[cycleRef]] to add the dollar signs.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5"],
    hints: [
        "Every row should read the same table.",
        "Change the table to `$A$2:$C$6` in `F2`, then select `F2:F5` and fill down.",
        "`=VLOOKUP(E2, $A$2:$C$6, 3, FALSE)` in `F2`, then select `F2:F5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:F5",
            expect: { formula: "=VLOOKUP(E2,$A$2:$C$6,3,FALSE)" },
            formula: true,
            changes: [{ set: { C2: 5 }, label: "the price of P-101 changed to $5.00" }],
            messages: {
                empty: {
                    lead: "{cell} has no formula yet.",
                    detail: "Select `F2:F5` and press [[fillDown]].",
                },
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "The table slid when you filled down, so the SKU fell outside it. Lock it with `$A$2:$C$6`.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the table is locked with $ and the column number is 3.",
                },
            },
        },
    ],
    pass: {
        lead: "Four prices from one formula.",
        detail: "Select `F5` and look at the formula bar: the SKU moved to `E5` and the table stayed on `$A$2:$C$6`.",
    },
    solution: [
        { do: "enter", cell: "F2", text: "=VLOOKUP(E2,$A$2:$C$6,3,FALSE)" },
        { do: "select", range: "F2:F5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const exact: ChoiceStep = {
    format: "choice",
    title: "Why FALSE?",
    cols: 1,
    task: "Every lookup in this exercise ends with FALSE.",
    question: "What does the FALSE at the end of VLOOKUP do?",
    options: [
        {
            label: "It asks for an exact match, and #N/A when there isn't one",
            why: "Right. Without it, VLOOKUP assumes the first column is sorted and returns the closest smaller value.",
        },
        {
            label: "It tells VLOOKUP the table has no header row",
            why: "VLOOKUP doesn't know about headers. The table you give it starts at row 2 here.",
        },
        {
            label: "It makes the match ignore upper and lower case",
            why: "VLOOKUP ignores case either way, so p-101 finds P-101 with or without FALSE.",
        },
    ],
    answer: 0,
    explain:
        "Leave FALSE out and VLOOKUP uses approximate match. On an unsorted list that returns a wrong value with no error, which is the trap in the next exercise.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "vlookup-exact-match",
    title: "VLOOKUP exact match",
    description: "The classic, and the FALSE it needs.",
    level: "starter",
    minutes: 6,
    icon: "search",
    access: "free",
    format: "guided",
    sheet: ORDER,
    steps: [lookup, column, fill, exact],
});
