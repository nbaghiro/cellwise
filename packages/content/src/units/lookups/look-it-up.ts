import type { AssembleStep } from "@cellwise/exercises/formats/assemble";
import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { ConceptStep } from "@cellwise/exercises/formats/concept";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

// The reference lesson "xlookup-intro": concept, predict, guided, choice, assemble, challenge and
// a recall question, on one price list.

const cur = { number: "currency" } as const;
const priceCells = ["C2", "C3", "C4", "C5", "C6"];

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

const ORDERS: Readonly<Record<string, CellInput>> = {
    E1: "Order SKU",
    F1: "Price",
    E2: "P-104",
    E3: "P-101",
    E4: "P-105",
    E5: "P-103",
};

const ORDER_SHEET: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: { ...PRICES, ...ORDERS },
    formats: Object.fromEntries([...priceCells, "F2", "F3", "F4", "F5"].map((a) => [a, cur])),
    widths: { B: 96, E: 100 },
    locked: ["A1:C6", "E1:F1", "E2:E5"],
    headers: ["A1:C1", "E1:F1"],
    start: "F2",
};

const concept: ConceptStep = {
    format: "concept",
    illus: "lookup",
    title: "Find a value in a table",
    idea: "**XLOOKUP** takes three things: what to look for, where to look, and what to bring back. It finds the first match in the look-in range and returns the value from the same row of the return range.",
    task: "Try a few SKUs on the right, including one that isn't in the table.",
};

const predict: PredictStep = {
    format: "predict",
    title: "Read it first",
    task: "Read the formula in `E2` before it runs.",
    sheet: {
        rows: 7,
        cols: 6,
        cells: { ...PRICES, E1: "Result" },
        formats: Object.fromEntries([...priceCells, "E2"].map((a) => [a, cur])),
        widths: { B: 96, E: 200 },
        headers: ["A1:C1", "E1"],
        start: "E2",
    },
    question: 'What does `=XLOOKUP("P-102", A2:A6, C2:C6)` return?',
    options: ["Pens", "$1.20", "P-102", "2"],
    answer: 1,
    reveal: [["E2", '=XLOOKUP("P-102", A2:A6, C2:C6)']],
    explain: "P-102 is in row 3 of the look-in range, so XLOOKUP returns `C3`, the price.",
    solution: [{ do: "press", key: "2" }],
};

const guided: GuidedStep = {
    format: "guided",
    title: "Look up one price",
    task: "In `F2`, look up the price of the SKU in `E2`.",
    concept:
        "Point at the cell rather than typing the SKU, so the formula still works when the order changes: `=XLOOKUP(E2, A2:A6, C2:C6)`.",
    keys: [
        ["Extend a range while pointing", "Shift+↓"],
        ["Edit the cell", "[[edit]]"],
    ],
    sheet: ORDER_SHEET,
    start: "F2",
    cells: ["F2"],
    hints: [
        "Start with `=XLOOKUP(` and click `E2` for the first argument.",
        "The look-in range is the SKU column, `A2:A6`. The return range is the price column, `C2:C6`.",
        "`=XLOOKUP(E2, A2:A6, C2:C6)`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            banned: [
                {
                    pattern: '"P-10\\d"',
                    flags: "i",
                    message: {
                        lead: "`F2` has the SKU typed in.",
                        detail: "Point at `E2` instead so the price follows the order.",
                    },
                },
            ],
            messages: {
                empty: { lead: "`F2` is empty.", detail: "Type `=XLOOKUP(` to start." },
            },
        },
        {
            kind: "value",
            cells: "F2",
            expect: { formula: "=XLOOKUP(E2,A2:A6,C2:C6)" },
            formula: true,
            changes: [{ set: { C5: 3 }, label: "the price of P-104 changed to $3.00" }],
            messages: {
                error: {
                    lead: "`F2` shows {value}.",
                    detail: "Check the look-in range covers `A2:A6` and the return range covers `C2:C6`.",
                },
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: "If that's the item name, the return range should be the price column, `C2:C6`, not `B2:B6`.",
                },
            },
        },
    ],
    pass: { lead: "Folders cost $2.75.", detail: "Change the price in `C5` and `F2` follows it." },
    solution: [{ do: "enter", cell: "F2", text: "=XLOOKUP(E2,A2:A6,C2:C6)" }],
};

const PRICE_ROWS = [
    ["SKU", "Item", "Price"],
    ["P-101", "Notebook", "4.50"],
    ["P-102", "Pens", "1.20"],
    ["P-103", "Stapler", "8.00"],
];

const choice: ChoiceStep = {
    format: "choice",
    title: "Which range comes back?",
    kicker: "Check your understanding",
    cols: 3,
    question: "You want each order's item name. Which range is the return range?",
    options: [
        {
            label: "A2:A6",
            visual: { kind: "range", rows: PRICE_ROWS, highlight: [1, 0, 3, 0] },
            why: "That's the look-in range. It holds what you search for, not what you get back.",
        },
        {
            label: "B2:B6",
            visual: { kind: "range", rows: PRICE_ROWS, highlight: [1, 1, 3, 1], color: 2 },
            why: "The names are in column B, so `B2:B6` is the return range.",
        },
        {
            label: "A1:C6",
            visual: { kind: "range", rows: PRICE_ROWS, highlight: [0, 0, 3, 2], color: 3 },
            why: "That's the whole table. VLOOKUP takes a table; XLOOKUP takes one column to return.",
        },
    ],
    answer: 1,
    explain:
        "The return range is the column with the answer in it. It needs the same number of rows as the look-in range.",
    solution: [{ do: "press", key: "2" }],
};

// Each argument carries its comma, so every token in the bank is different.
const TOKENS = ["XLOOKUP(", "E2", ", A2:A6", ", C2:C6", ', "Not found"', ")"];

const assemble: AssembleStep = {
    format: "assemble",
    title: "Say what to show when it's missing",
    task: "P-999 isn't in the price list. Build a formula for `F2` that shows `Not found` instead of `#N/A`.",
    concept: "XLOOKUP's fourth argument is what to return when nothing matches.",
    sheet: {
        rows: 7,
        cols: 6,
        cells: { ...PRICES, E1: "Order SKU", F1: "Price", E2: "P-999" },
        formats: Object.fromEntries([...priceCells, "F2"].map((a) => [a, cur])),
        widths: { B: 96, E: 100 },
        headers: ["A1:C1", "E1:F1"],
        start: "F2",
    },
    start: "F2",
    target: "F2",
    tokens: TOKENS,
    extra: [", B2:B6", "VLOOKUP(", ", FALSE"],
    expect: { formula: '=XLOOKUP(E2,A2:A6,C2:C6,"Not found")' },
    changes: [
        {
            set: { E2: "P-103" },
            label: "E2 changed to P-103",
            tip: "The formula should still look up whatever is in E2.",
        },
    ],
    hints: [
        "Same three arguments as before, then one more.",
        'The last argument is the text `"Not found"`, before the closing bracket.',
    ],
    explain: "When the SKU exists you get its price. When it doesn't, you get the message.",
    solution: TOKENS.map((value) => ({
        do: "click" as const,
        testid: "fmt-assemble-token",
        attr: "data-value",
        value,
    })),
};

const challenge: ChallengeStep = {
    format: "challenge",
    title: "Price the whole order",
    task: "Fill `F2:F5` with the price of each SKU in column E. Use any lookup you like.",
    sheet: ORDER_SHEET,
    start: "F2",
    checks: [
        {
            kind: "value",
            cells: "F2:F5",
            expect: { formula: "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)" },
            formula: true,
            changes: [
                { set: { C2: 5 }, label: "the price of P-101 changed to $5.00" },
                {
                    set: { A3: "P-104", B3: "Folders", C3: 2.75, A5: "P-102", B5: "Pens", C5: 1.2 },
                    label: "P-102 and P-104 swapped rows in the price list",
                    tip: "Lock the table ranges with $ so they don't slide when you fill down.",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If the rows above are right, the ranges probably slid when you filled down. Lock them with $.",
                },
            },
        },
    ],
    cells: ["F2", "F3", "F4", "F5"],
    pass: {
        lead: "Solved, and it holds up with changed inputs.",
        detail: "Compare your formula with the other solutions below.",
    },
    hints: [
        "Write the formula once in `F2` so it works when filled down.",
        "The ranges need dollar signs: `$A$2:$A$6` and `$C$2:$C$6`. Then fill down with [[fillDown]].",
        "`=XLOOKUP(E2, $A$2:$A$6, $C$2:$C$6)`, filled down to `F5`.",
    ],
    solutions: [
        "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)",
        "=VLOOKUP(E2,$A$2:$C$6,3,FALSE)",
        "=INDEX($C$2:$C$6,MATCH(E2,$A$2:$A$6,0))",
    ],
    solution: [
        { do: "enter", cell: "F2", text: "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)" },
        { do: "select", range: "F2:F5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const recall: ChoiceStep = {
    format: "choice",
    title: "Why XLOOKUP?",
    kicker: "Recall",
    cols: 1,
    question:
        "A colleague's VLOOKUP returns the wrong price but no error. What's the most likely cause?",
    options: [
        {
            label: "The fourth argument was left out, so it used approximate match",
            why: "Right. Without FALSE, VLOOKUP finds the closest smaller value in a list it assumes is sorted.",
        },
        {
            label: "The SKU column isn't the first column of the table",
            why: "That would usually return #N/A rather than a wrong value.",
        },
        { label: "The table has a header row", why: "Headers don't cause wrong matches." },
    ],
    answer: 0,
    explain: "XLOOKUP uses exact match by default, which is one reason to prefer it.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "look-it-up",
    title: "Look it up",
    description: "XLOOKUP from first principles.",
    level: "core",
    minutes: 8,
    icon: "search-check",
    access: "pro",
    format: "guided",
    steps: [concept, predict, guided, choice, assemble, challenge, recall],
});
