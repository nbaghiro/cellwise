import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

/** A size chart laid out across the top, with orders to look up underneath. */
const SIZES: SheetSpec = {
    rows: 10,
    cols: 5,
    cells: {
        A1: "Size",
        B1: "S",
        C1: "M",
        D1: "L",
        E1: "XL",
        A2: "Price",
        B2: 12,
        C2: 15,
        D2: 18,
        E2: 21,
        A3: "In stock",
        B3: 40,
        C3: 25,
        D3: 8,
        E3: 3,
        A6: "Order size",
        B6: "Price",
        C6: "In stock",
        A7: "M",
        A8: "XL",
        A9: "S",
    },
    formats: { B2: cur, C2: cur, D2: cur, E2: cur, B7: cur, B8: cur, B9: cur },
    widths: { A: 100, C: 80 },
    headers: ["A1:A3", "A6:C6"],
    locked: ["A1:E3", "A6:C6", "A7:A9"],
    start: "B7",
};

const price: GuidedStep = {
    format: "guided",
    title: "Look across the top",
    task: "In `B7`, use HLOOKUP to find the price of the size in `A7`.",
    concept:
        "HLOOKUP is VLOOKUP on its side. It looks along the top row of a table and returns a value from a row below it, counted from the top: `=HLOOKUP(A7, B1:E3, 2, FALSE)`.",
    start: "B7",
    cells: ["B7"],
    hints: [
        "Start with `=HLOOKUP(` and click `A7`.",
        "The table is `B1:E3`. Prices are its second row, so the row number is 2.",
        "`=HLOOKUP(A7, B1:E3, 2, FALSE)`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "B7",
            functions: ["HLOOKUP"],
            messages: {
                empty: { lead: "`B7` is still empty.", detail: "Type `=HLOOKUP(` to start." },
                function: {
                    lead: "`B7` doesn't use HLOOKUP.",
                    detail: "This step practises HLOOKUP, which you'll meet in older workbooks.",
                },
            },
        },
        {
            kind: "value",
            cells: "B7",
            expect: { formula: "=HLOOKUP(A7,B1:E3,2,FALSE)" },
            formula: true,
            changes: [
                { set: { A7: "L" }, label: "the size in A7 changed to L" },
                { set: { C2: 16 }, label: "the price of M changed to $16.00" },
            ],
            messages: {
                wrong: {
                    lead: "`B7` shows {value}.",
                    detail: "If that's the stock count, the row number should be 2. Rows count from the top of the table.",
                },
            },
        },
    ],
    pass: {
        lead: "A medium costs $15.00.",
        detail: "Change the price in `C2` and `B7` follows it.",
    },
    solution: [{ do: "enter", cell: "B7", text: "=HLOOKUP(A7,B1:E3,2,FALSE)" }],
};

const fill: GuidedStep = {
    format: "guided",
    title: "Fill the prices down",
    task: "Lock the table in `B7` with $, then fill the price down to `B9`.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "B7",
    cells: ["B7", "B8", "B9"],
    hints: [
        "Filled down, `B1:E3` would slide to `B2:E4` and lose the sizes.",
        "Make the table `$B$1:$E$3`, then select `B7:B9` and fill down.",
        "`=HLOOKUP(A7, $B$1:$E$3, 2, FALSE)` in `B7`, then select `B7:B9` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B7:B9",
            expect: { formula: "=HLOOKUP(A7,$B$1:$E$3,2,FALSE)" },
            formula: true,
            changes: [{ set: { E2: 24 }, label: "the price of XL changed to $24.00" }],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "The table slid down when you filled, so the sizes fell outside it. Lock it with `$B$1:$E$3`.",
                },
            },
        },
    ],
    pass: { lead: "Three prices from one formula." },
    solution: [
        { do: "enter", cell: "B7", text: "=HLOOKUP(A7,$B$1:$E$3,2,FALSE)" },
        { do: "select", range: "B7:B9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const stock: GuidedStep = {
    format: "guided",
    title: "Bring back another row",
    task: "In `C7:C9`, show how many of each size are in stock.",
    sheet: "keep",
    start: "C7",
    cells: ["C7", "C8", "C9"],
    hints: [
        "Same lookup, a different row of the table.",
        "Stock is the third row of `$B$1:$E$3`.",
        "`=HLOOKUP(A7, $B$1:$E$3, 3, FALSE)` in `C7`, then fill down to `C9`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C7:C9",
            expect: { formula: "=HLOOKUP(A7,$B$1:$E$3,3,FALSE)" },
            formula: true,
            changes: [{ set: { E3: 0 }, label: "the XL stock dropped to 0" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Stock is row 3 of the table.",
                },
            },
        },
    ],
    pass: {
        lead: "Only 3 XL left.",
        detail: "XLOOKUP works across rows too: `=XLOOKUP(A7, $B$1:$E$1, $B$3:$E$3)` gives the same result.",
    },
    solution: [
        { do: "enter", cell: "C7", text: "=HLOOKUP(A7,$B$1:$E$3,3,FALSE)" },
        { do: "select", range: "C7:C9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const read: PredictStep = {
    format: "predict",
    title: "Read one first",
    task: "Read the formula before it runs.",
    sheet: "keep",
    start: "D1",
    question: 'What does `=HLOOKUP("L", B1:E3, 3, FALSE)` return? Type the number.',
    answer: 8,
    explain: "L is the third column of the table, and row 3 is stock, so it returns 8.",
    solution: [{ do: "type", text: "8" }],
};

export default defineExercise({
    slug: "hlookup",
    title: "HLOOKUP",
    description: "Look along a row instead of down a column.",
    level: "starter",
    minutes: 5,
    icon: "arrow-left-right",
    access: "pro",
    format: "guided",
    sheet: SIZES,
    steps: [price, fill, stock, read],
});
