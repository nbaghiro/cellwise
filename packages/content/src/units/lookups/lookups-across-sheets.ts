import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6];
const grownRows = [...rows, 7];

const ORDER_CELLS: Readonly<Record<string, CellInput>> = {
    A1: "SKU",
    B1: "Qty",
    C1: "Price",
    D1: "Total",
    A2: "P-104",
    B2: 20,
    A3: "P-101",
    B3: 12,
    A4: "P-105",
    B4: 15,
    A5: "P-103",
    B5: 3,
    A6: "P-102",
    B6: 40,
    ...Object.fromEntries(rows.map((r) => [`D${R(r)}`, `=B${R(r)}*C${R(r)}`])),
};

const PRICE_CELLS: Readonly<Record<string, CellInput>> = {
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

const currency = (cols: readonly string[], at: readonly number[]) =>
    Object.fromEntries(cols.flatMap((c) => at.map((r) => [c + R(r), cur])));

/** An order on the first sheet and the price list on a second, in a different order. */
const BOOK: SheetSpec = {
    sheets: [
        { name: "Orders", cells: ORDER_CELLS, formats: currency(["C", "D"], rows) },
        { name: "Prices", cells: PRICE_CELLS, formats: currency(["C"], grownRows) },
    ],
    rows: 8,
    cols: 4,
    widths: { B: 96 },
    locked: ["Orders!A1:D1", "Orders!A2:B6", "Orders!D2:D6", "Prices!A1:C6"],
    headers: ["Orders!A1:D1", "Prices!A1:C1"],
    start: "C2",
};

const fixedLookup = (r: number) => `=XLOOKUP(A${R(r)},Prices!$A$2:$A$6,Prices!$C$2:$C$6)`;

/** The same workbook a week later: P-106 is on the price list and on the order. */
const grown = (priced: readonly number[]): SheetSpec => ({
    sheets: [
        {
            name: "Orders",
            cells: {
                ...ORDER_CELLS,
                A7: "P-106",
                B7: 10,
                D7: "=B7*C7",
                ...Object.fromEntries(priced.map((r) => [`C${R(r)}`, fixedLookup(r)])),
            },
            formats: currency(["C", "D"], grownRows),
        },
        {
            name: "Prices",
            cells: { ...PRICE_CELLS, A7: "P-106", B7: "Labels", C7: 5.25 },
            formats: currency(["C"], [...grownRows, 8]),
        },
    ],
    rows: 9,
    cols: 4,
    widths: { B: 96 },
    locked: ["Orders!A1:D1", "Orders!A2:B7", "Orders!D2:D7", "Prices!A1:C7"],
    headers: ["Orders!A1:D1", "Prices!A1:C1"],
    start: "C7",
});

const across: GuidedStep = {
    format: "guided",
    title: "Look up on another sheet",
    task: "In `C2` on Orders, look up the price of the SKU in `A2` from the Prices sheet. Then fill it down to `C6`.",
    concept:
        "A lookup range can be on any sheet: put the sheet name and ! before it, as in `Prices!$A$2:$A$6`. You can also click the Prices tab while you write the formula and select the range there.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    hints: [
        "It's the same XLOOKUP as before. Only the ranges live on the Prices sheet.",
        "Look in `Prices!$A$2:$A$6` and return from `Prices!$C$2:$C$6`.",
        "`=XLOOKUP(A2, Prices!$A$2:$A$6, Prices!$C$2:$C$6)` in `C2`, then fill down to `C6`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: "=XLOOKUP(A2,Prices!$A$2:$A$6,Prices!$C$2:$C$6)" },
            formula: true,
            changes: [
                { set: { "Prices!C3": 1.5 }, label: "the price of pens changed to $1.50" },
                {
                    set: { A2: "P-102" },
                    label: "the first SKU changed to P-102",
                    tip: "Look the SKU up by its value rather than pointing at a matching row on Prices.",
                },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "The Prices ranges slid as you filled down, so the SKU fell outside them. Lock them with $.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the look-in range is the SKU column and the return range is the price column.",
                },
            },
        },
    ],
    pass: {
        lead: "Five prices from another sheet.",
        detail: "Change a price on Prices and the total on Orders follows it.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=XLOOKUP(A2,Prices!$A$2:$A$6,Prices!$C$2:$C$6)" },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const added: PredictStep = {
    format: "predict",
    title: "A new product",
    task: "A week later, P-106 (Labels, $5.25) has been added in row 7 of Prices, and someone has ordered it in row 7 of Orders. Every price on Orders still uses the lookup you wrote.",
    sheet: grown(rows),
    start: "C7",
    question:
        "`C7` will hold `=XLOOKUP(A7, Prices!$A$2:$A$6, Prices!$C$2:$C$6)`. What does it show?",
    options: ["$5.25", "#N/A", "$0.00", "#REF!"],
    answer: 1,
    reveal: [["C7", fixedLookup(7)]],
    explain:
        "The ranges end at row 6, so row 7 is outside them and XLOOKUP doesn't find P-106. A range that stops at the last row has to be widened every time the list grows.",
    solution: [{ do: "press", key: "2" }],
};

const columns: GuidedStep = {
    format: "guided",
    title: "Let the list grow",
    task: "Rewrite `C2` to look in the whole of columns A and C on Prices, so new rows count. Fill it down to `C7`.",
    concept:
        "`Prices!$A:$A` means all of column A. New products added at the bottom are found without editing the formula. A table does the same job, and the Tables unit covers it.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: grown(grownRows),
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7"],
    hints: [
        "Replace each range with a whole column on Prices.",
        "Use `Prices!$A:$A` to look in and `Prices!$C:$C` to return from.",
        "`=XLOOKUP(A2, Prices!$A:$A, Prices!$C:$C)` in `C2`, then fill down to `C7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C7",
            expect: { formula: "=XLOOKUP(A2,Prices!$A:$A,Prices!$C:$C)" },
            formula: true,
            changes: [
                {
                    set: {
                        "Prices!A8": "P-107",
                        "Prices!B8": "Tags",
                        "Prices!C8": 2.4,
                        A6: "P-107",
                    },
                    label: "P-107 was added in row 8 of Prices and ordered in A6",
                    tip: "Look in whole columns, such as `Prices!$A:$A`, so new rows are included.",
                },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "Its range still stops at row 6. Use `Prices!$A:$A` and `Prices!$C:$C`, then fill down to `C7`.",
                },
            },
        },
    ],
    pass: {
        lead: "Labels cost $5.25, and new products will be found too.",
        detail: "Add a product or change a price on Prices, and Orders follows.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=XLOOKUP(A2,Prices!$A:$A,Prices!$C:$C)" },
        { do: "select", range: "C2:C7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "lookups-across-sheets",
    title: "Lookups across sheets",
    description: "Bring prices in from another sheet.",
    level: "stretch",
    minutes: 6,
    icon: "file-search",
    access: "pro",
    format: "guided",
    sheet: BOOK,
    steps: [across, added, columns],
});
