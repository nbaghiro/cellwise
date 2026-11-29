import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const ORDERS: Readonly<Record<string, CellInput>> = {
    A1: "Order",
    B1: "Region",
    C1: "Qty",
    D1: "Amount",
    A2: "SO-1041",
    B2: "North",
    C2: 4,
    D2: 420,
    A3: "SO-1042",
    B3: "South",
    C3: 10,
    D3: 1280,
    A4: "SO-1043",
    B4: "East",
    C4: 3,
    D4: 315,
    A5: "SO-1044",
    B5: "North",
    C5: 6,
    D5: 760,
    A6: "SO-1045",
    B6: "West",
    C6: 15,
    D6: 2140,
    A7: "SO-1046",
    B7: "North",
    C7: 1,
    D7: 95,
    A8: "Total",
};

/** Six orders in a table called Sales with its total row turned on in row 8. */
const SALES: SheetSpec = {
    rows: 9,
    cols: 4,
    cells: ORDERS,
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => [`D${R(r)}`, cur])),
        A8: { bold: true },
    },
    tables: [{ name: "Sales", range: "A1:D8", totals: true }],
    widths: { A: 90, B: 80, D: 100 },
    locked: ["A1:D7", "A8:B8"],
    headers: ["A1:D1"],
    start: "D8",
};

const ADDRESSES = "(^|[^A-Za-z0-9_])\\$?[A-D]\\$?[0-9]";

const noAddresses = (cell: string) => ({
    pattern: ADDRESSES,
    flags: "i",
    message: {
        lead: `\`${cell}\` uses cell addresses.`,
        detail: "Inside the table, name the column instead, such as `[Amount]`.",
    },
});

const sum: GuidedStep = {
    format: "guided",
    title: "Sum in the total row",
    task: "Row 8 is the table's total row. In `D8`, total the Amount column the way the total row does, with SUBTOTAL.",
    concept:
        "When you tick Total Row, Excel writes `=SUBTOTAL(109,[Amount])`. 109 means sum, and SUBTOTAL leaves out rows a filter hides, so the total matches what's on screen. Inside the table, `[Amount]` is enough.",
    start: "D8",
    cells: ["D8"],
    hints: [
        "The function is SUBTOTAL, and the code for a sum is 109.",
        "Type `=SUBTOTAL(109,` then `[Amount]`, then close the bracket.",
        "`=SUBTOTAL(109,[Amount])` in `D8`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D8",
            expect: { formula: "=SUBTOTAL(109,[Amount])" },
            formula: true,
            changes: [{ set: { D3: 1500 }, label: "order SO-1042 changed to $1,500.00" }],
            messages: {
                wrong: { lead: "`D8` shows {value}.", detail: "It should total `D2:D7`." },
            },
        },
        {
            kind: "formula",
            cells: "D8",
            functions: ["SUBTOTAL"],
            banned: [noAddresses("D8")],
            messages: {
                function: {
                    lead: "`D8` doesn't use SUBTOTAL.",
                    detail: "SUM counts rows a filter hides. Use `=SUBTOTAL(109,[Amount])`.",
                },
            },
        },
    ],
    pass: { lead: "Total: $5,010.00." },
    solution: [{ do: "enter", cell: "D8", text: "=SUBTOTAL(109,[Amount])" }],
};

const average: GuidedStep = {
    format: "guided",
    title: "Average in the total row",
    task: "In `C8`, show the average quantity per order. The SUBTOTAL code for an average is 101.",
    concept:
        "Each cell in the total row can use a different function from its list: sum, average, count, max and more. Each one is a SUBTOTAL with its own code.",
    sheet: "keep",
    start: "C8",
    cells: ["C8"],
    hints: [
        "Same function as `D8`, a different code and column.",
        "`=SUBTOTAL(101,[Qty])` in `C8`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C8",
            expect: { formula: "=SUBTOTAL(101,[Qty])" },
            formula: true,
            changes: [{ set: { C2: 10 }, label: "order SO-1041 changed to 10" }],
            messages: {
                wrong: { lead: "`C8` shows {value}.", detail: "It should average `C2:C7`." },
            },
        },
        {
            kind: "formula",
            cells: "C8",
            functions: ["SUBTOTAL"],
            banned: [noAddresses("C8")],
            messages: {
                function: {
                    lead: "`C8` doesn't use SUBTOTAL.",
                    detail: "AVERAGE counts rows a filter hides. Use `=SUBTOTAL(101,[Qty])`.",
                },
            },
        },
    ],
    pass: { lead: "6.5 items per order on average." },
    solution: [{ do: "enter", cell: "C8", text: "=SUBTOTAL(101,[Qty])" }],
};

const filtered: PredictStep = {
    format: "predict",
    title: "Filter the table",
    task: "The table is now filtered to show North only, so rows 3, 4 and 6 are hidden.",
    sheet: {
        ...SALES,
        cells: { ...ORDERS, C8: "=SUBTOTAL(101,[Qty])" },
        hidden: { Sheet1: [3, 4, 6] },
        features: { filter: { Sheet1: { range: "A1:D7", columns: { B: { values: ["North"] } } } } },
    },
    question: "What does the total in `D8` show now?",
    answer: 1275,
    answerFormat: cur,
    reveal: [["D8", "=SUBTOTAL(109,[Amount])"]],
    explain:
        "SUBTOTAL leaves out the hidden rows, so the total is 420 + 760 + 95 = $1,275.00. A SUM over the column would still show $5,010.00.",
    solution: [{ do: "type", text: "1275" }],
};

export default defineExercise({
    slug: "total-row",
    title: "Total row",
    description: "Totals that follow a filter, from the table's own total row.",
    level: "core",
    minutes: 5,
    icon: "calculator",
    access: "pro",
    format: "guided",
    sheet: SALES,
    steps: [sum, average, filtered],
});
