import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const PER_UNIT: SheetSpec = {
    rows: 6,
    cols: 4,
    cells: {
        A1: "Product",
        B1: "Revenue",
        C1: "Units",
        D1: "Per unit",
        A2: "Notebook",
        B2: 540,
        C2: 120,
        A3: "Planner",
        B3: 0,
        C3: 0,
        A4: "Stapler",
        B4: 96,
        C4: 12,
        A5: "Folders",
        B5: 330,
        C5: 132,
    },
    formats: Object.fromEntries(
        ["B", "D"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), cur])),
    ),
    widths: { A: 100, D: 100 },
    locked: ["A1:D1", "A2:C5"],
    headers: ["A1:D1"],
    start: "D2",
};

const divide: GuidedStep = {
    format: "guided",
    title: "Divide without the error",
    task: "In `D2`, divide revenue by units. The Planner hasn't sold yet, so show **No sales** where the division fails. Fill it down to `D5`.",
    concept:
        '**IFERROR** takes a formula and what to show if it returns any error: `=IFERROR(B2/C2,"No sales")`. When the formula works, you get its result.',
    keys: [["Fill down", "[[fillDown]]"]],
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "Wrap the division in IFERROR.",
        'The second argument is the text to show, in quotes: `"No sales"`.',
        '`=IFERROR(B2/C2,"No sales")` in `D2`, then fill down to `D5`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "D2:D5",
            anyOf: ["IFERROR", "IFNA", "IF"],
            messages: {
                function: {
                    lead: "{cell} has no way to catch the error.",
                    detail: "Wrap the division in IFERROR.",
                },
            },
        },
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: '=IFERROR(B2/C2,"No sales")' },
            formula: true,
            changes: [
                { set: { B3: 60, C3: 4 }, label: "the Planner sold 4 for $60.00" },
                { set: { C2: 0 }, label: "the Notebook's units changed to 0" },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "Wrap the division in IFERROR so a failed division shows No sales.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "The Planner shows No sales.",
        detail: "When it sells, its row works out the price per unit on its own.",
    },
    solution: [
        { do: "enter", cell: "D2", text: '=IFERROR(B2/C2,"No sales")' },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const LOOKUP: SheetSpec = {
    rows: 7,
    cols: 5,
    cells: {
        A1: "SKU",
        B1: "Price",
        A2: "P-101",
        B2: 4.5,
        A3: "P-102",
        B3: 1.2,
        A4: "P-103",
        B4: 8,
        A5: "P-104",
        B5: 2.75,
        A6: "P-105",
        B6: 3.1,
        D1: "Order SKU",
        E1: "Price",
        D2: "P-104",
        D3: "P-110",
        D4: "P-101",
        D5: "P-103",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`B${R(r)}`, cur])),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`E${R(r)}`, cur])),
    },
    widths: { D: 100, E: 100 },
    locked: ["A1:E1", "A2:B6", "D2:D5"],
    headers: ["A1:B1", "D1:E1"],
    start: "E2",
};

const missing: GuidedStep = {
    format: "guided",
    title: "Catch only the missing ones",
    task: "In `E2`, look up the price of the SKU in `D2`. Show **Not listed** when the SKU isn't in the price list, and fill it down to `E5`.",
    concept:
        '**IFNA** catches only #N/A, the error a lookup gives when nothing matches: `=IFNA(VLOOKUP(D2,$A$2:$B$6,2,FALSE),"Not listed")`. A typo in the formula still shows its own error, so it doesn\'t get hidden.',
    sheet: LOOKUP,
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    hints: [
        "Write the VLOOKUP first, then wrap it in IFNA.",
        "Lock the price list with $ so it stays put when you fill down: `$A$2:$B$6`.",
        '`=IFNA(VLOOKUP(D2,$A$2:$B$6,2,FALSE),"Not listed")` in `E2`, then fill down to `E5`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "E2:E5",
            functions: ["IFNA"],
            messages: {
                function: {
                    lead: "{cell} doesn't use IFNA.",
                    detail: "IFERROR works too, but it also hides mistakes. This task asks for IFNA.",
                },
            },
        },
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: '=IFNA(VLOOKUP(D2,$A$2:$B$6,2,FALSE),"Not listed")' },
            formula: true,
            changes: [
                { set: { D3: "P-102" }, label: "the SKU in D3 changed to P-102" },
                { set: { B5: 3 }, label: "the price of P-104 changed to $3.00" },
            ],
        },
    ],
    pass: {
        lead: "P-110 shows Not listed.",
        detail: "The other three found their prices, and a real mistake would still show.",
    },
    solution: [
        { do: "enter", cell: "E2", text: '=IFNA(VLOOKUP(D2,$A$2:$B$6,2,FALSE),"Not listed")' },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const which: PredictStep = {
    format: "predict",
    title: "What IFNA lets through",
    task: "The Planner's row divides by zero units. Read the formula before it runs.",
    sheet: { ...PER_UNIT, start: "D3" },
    question: "`D3` will hold `=IFNA(B3/C3,0)`. What does it show?",
    options: ["0", "#DIV/0!", "#N/A", "Nothing"],
    answer: 1,
    reveal: [["D3", "=IFNA(B3/C3,0)"]],
    explain:
        "IFNA catches only #N/A, so the #DIV/0! comes through. Use IFNA round lookups and IFERROR where any error should be replaced.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "catching-errors",
    title: "Catching errors",
    description: "Show something useful instead of an error with IFERROR and IFNA.",
    level: "core",
    minutes: 6,
    icon: "umbrella",
    access: "pro",
    format: "guided",
    sheet: PER_UNIT,
    steps: [divide, missing, which],
});
