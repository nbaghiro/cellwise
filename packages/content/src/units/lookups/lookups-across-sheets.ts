import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6];

/** An order on the first sheet and the price list on a second, in a different order. */
const BOOK: SheetSpec = {
    sheets: [
        {
            name: "Orders",
            cells: {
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
            },
            formats: Object.fromEntries(
                ["C", "D"].flatMap((c) => rows.map((r) => [c + R(r), cur])),
            ),
        },
        {
            name: "Prices",
            cells: {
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
            },
            formats: Object.fromEntries([2, 3, 4, 5, 6, 7].map((r) => [`C${R(r)}`, cur])),
        },
    ],
    rows: 8,
    cols: 4,
    widths: { B: 96 },
    locked: ["Orders!A1:D1", "Orders!A2:B6", "Orders!D2:D6", "Prices!A1:C6"],
    headers: ["Orders!A1:D1", "Prices!A1:C1"],
    start: "C2",
};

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
    task: "A colleague adds P-106, Labels at $5.25, in row 7 of Prices. Then someone orders it on Orders.",
    sheet: "keep",
    start: "C2",
    question: "What does the lookup show for P-106?",
    options: ["$5.25", "#N/A", "$0.00", "#REF!"],
    answer: 1,
    explain:
        "The ranges end at row 6, so row 7 is outside them and XLOOKUP doesn't find P-106. A range that stops at the last row has to be widened every time the list grows.",
    solution: [{ do: "press", key: "2" }],
};

const columns: GuidedStep = {
    format: "guided",
    title: "Let the list grow",
    task: "Rewrite `C2` to look in the whole of columns A and C on Prices, so new rows count. Fill it down to `C6`.",
    concept:
        "`Prices!$A:$A` means all of column A. New products added at the bottom are found without editing the formula. A table does the same job, and the Tables unit covers it.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    hints: [
        "Replace each range with a whole column on Prices.",
        "Use `Prices!$A:$A` to look in and `Prices!$C:$C` to return from.",
        "`=XLOOKUP(A2, Prices!$A:$A, Prices!$C:$C)` in `C2`, then fill down to `C6`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: "=XLOOKUP(A2,Prices!$A:$A,Prices!$C:$C)" },
            formula: true,
            changes: [
                {
                    set: {
                        "Prices!A7": "P-106",
                        "Prices!B7": "Labels",
                        "Prices!C7": 5.25,
                        A6: "P-106",
                    },
                    label: "P-106 was added in row 7 of Prices and ordered in A6",
                    tip: "Look in whole columns, such as `Prices!$A:$A`, so new rows are included.",
                },
            ],
        },
    ],
    pass: {
        lead: "New products are found without editing the formula.",
        detail: "Add a product or change a price on Prices, and Orders follows.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=XLOOKUP(A2,Prices!$A:$A,Prices!$C:$C)" },
        { do: "select", range: "C2:C6" },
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
