import type { SheetSpec } from "@cellwise/exercises";
import type { CellStyle, FormatStep } from "@cellwise/exercises/formats/format";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const ROWS = [2, 3, 4, 5];

const storedValue: PredictStep = {
    format: "predict",
    title: "What the cell holds",
    task: "`B2` shows **7.5%**. The percentage is only how it looks: the cell holds a plain number.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Item", B1: "Discount", C1: "Times 100", A2: "Desk lamp", B2: 0.075 },
        formats: { B2: pct },
        widths: { A: 100, C: 100 },
        headers: ["A1:C1"],
        start: "C2",
    },
    question: "`C2` will hold `=B2*100`. What does it return? Type the number.",
    answer: 7.5,
    reveal: [["C2", "=B2*100"]],
    explain:
        "`B2` holds 0.075. The Percentage format multiplies by 100 for display only, so formulas still see 0.075.",
    solution: [{ do: "type", text: "7.5" }],
};

const TARGET: Readonly<Record<string, CellStyle>> = {
    ...Object.fromEntries(["A1", "B1", "C1", "D1"].map((a) => [a, { bold: true }])),
    ...Object.fromEntries(
        ROWS.flatMap((r): [string, CellStyle][] => [
            [`B${String(r)}`, { number: "number" }],
            [`C${String(r)}`, cur],
            [`D${String(r)}`, pct],
        ]),
    ),
};

const PRICE_LIST: SheetSpec = {
    rows: 6,
    cols: 4,
    cells: {
        A1: "Product",
        B1: "Units sold",
        C1: "Price",
        D1: "Discount",
        A2: "Desk lamp",
        B2: 1250,
        C2: 34.5,
        D2: 0.1,
        A3: "Office chair",
        B3: 860,
        C3: 189,
        D3: 0.15,
        A4: "Monitor arm",
        B4: 2310,
        C4: 59.99,
        D4: 0.05,
        A5: "Cable tray",
        B5: 4075,
        C5: 12.75,
        D5: 0.2,
    },
    widths: { A: 120, B: 110 },
    start: "A1",
};

const matched = {
    lead: "Matches the target.",
    detail: "The numbers haven't changed. Only the way they're shown has.",
};

const priceList: FormatStep = {
    format: "format",
    title: "Format the price list",
    task: "Make `A1:D5` match the target: bold headers, units sold with thousands separators, prices as currency and discounts as percentages.",
    sheet: PRICE_LIST,
    compare: "A1:D5",
    target: TARGET,
    keys: [
        ["Bold", "[[bold]]"],
        ["Number", "[[number]]"],
        ["Currency", "[[currency]]"],
        ["Percent", "[[percent]]"],
    ],
    checks: [
        { kind: "format", cells: "A1:D1", bold: true },
        { kind: "format", cells: "B2:B5", number: "number" },
        { kind: "format", cells: "C2:C5", number: "currency" },
        { kind: "format", cells: "D2:D5", number: "percent" },
    ],
    done: matched,
    pass: matched,
    solution: [
        { do: "select", range: "A1:D1" },
        { do: "keys", shortcut: "bold" },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "number" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "currency" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "percent" },
    ],
};

const rounding: PredictStep = {
    format: "predict",
    title: "Shown rounded, stored in full",
    task: "Three costs each hold 0.333 and show **$0.33** in the Currency format. `B5` is about to add them up.",
    sheet: {
        rows: 6,
        cols: 2,
        cells: {
            A1: "Cost",
            B1: "Amount",
            A2: "Paper",
            B2: 0.333,
            A3: "Ink",
            B3: 0.333,
            A4: "Postage",
            B4: 0.333,
            A5: "Total",
        },
        formats: { B2: cur, B3: cur, B4: cur, B5: cur, A5: { bold: true } },
        widths: { A: 100 },
        headers: ["A1:B1"],
        start: "B5",
    },
    question: "`B5` will hold `=SUM(B2:B4)`. What does it show?",
    options: ["$0.99", "$1.00", "$0.999", "$0.33"],
    answer: 1,
    reveal: [["B5", "=SUM(B2:B4)"]],
    explain:
        "SUM adds the stored values, 0.999 in all, and the format rounds that to $1.00. When a total looks a cent out, the format is usually rounding the parts.",
    solution: [{ do: "press", key: "2" }],
};

const ORDERS: SheetSpec = {
    rows: 5,
    cols: 2,
    cells: {
        A1: "Order",
        B1: "Placed",
        A2: "SO-1041",
        B2: 46336,
        A3: "SO-1042",
        B3: 46339,
        A4: "SO-1043",
        B4: 46345,
        A5: "SO-1044",
        B5: 46351,
    },
    widths: { A: 100, B: 120 },
    headers: ["A1:B1"],
    locked: ["A1:A5", "B1"],
    start: "B2",
};

const dated: FormatStep = {
    format: "format",
    title: "Numbers that are dates",
    task: "The order dates came in as plain numbers. Show `B2:B5` as dates.",
    concept:
        "Excel stores a date as the number of days since 1 January 1900, so 46336 is 10 November 2026. The Date format only changes how it's shown.",
    sheet: ORDERS,
    compare: "B2:B5",
    target: Object.fromEntries([2, 3, 4, 5].map((r) => [`B${String(r)}`, { number: "date" }])),
    keys: [["Date", "[[dateFormat]]"]],
    checks: [{ kind: "format", cells: "B2:B5", number: "date" }],
    hints: ["Select `B2:B5`.", "Press [[dateFormat]]."],
    pass: {
        lead: "Four dates in November.",
        detail: "The cells still hold numbers, so you can subtract one date from another.",
    },
    solution: [
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "dateFormat" },
    ],
};

export default defineExercise({
    slug: "number-formats",
    title: "Number formats",
    description: "Currency, percentages, dates and thousands separators from the keyboard.",
    level: "starter",
    minutes: 5,
    icon: "hash",
    access: "free",
    format: "format",
    steps: [storedValue, priceList, dated, rounding],
});
