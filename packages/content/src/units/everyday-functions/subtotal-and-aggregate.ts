import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const money = (rows: readonly number[]) => Object.fromEntries(rows.map((r) => [`B${R(r)}`, cur]));

const hiddenRows: PredictStep = {
    format: "predict",
    title: "Hidden rows",
    task: "Rows 4 and 6 were hidden by hand. `B9` adds up every row with SUM.",
    concept:
        "**SUBTOTAL** takes a function number and a range. 9 is SUM and 109 is SUM that skips hidden rows.",
    sheet: {
        rows: 10,
        cols: 2,
        cells: {
            A1: "Team",
            B1: "Cost",
            A2: "Sales",
            B2: 1200,
            A3: "Marketing",
            B3: 800,
            A4: "Travel",
            B4: 450,
            A5: "Office",
            B5: 300,
            A6: "Training",
            B6: 650,
            A7: "IT",
            B7: 900,
            A9: "SUM",
            B9: "=SUM(B2:B7)",
            A10: "SUBTOTAL 109",
        },
        formats: money([2, 3, 4, 5, 6, 7, 9, 10]),
        hidden: { Sheet1: [4, 6] },
        widths: { A: 110, B: 100 },
        headers: ["A1:B1"],
        start: "B10",
    },
    question: "`B10` will hold `=SUBTOTAL(109,B2:B7)`. What does it show?",
    options: ["$4,300.00", "$3,200.00", "$1,100.00", "#VALUE!"],
    answer: 1,
    reveal: [["B10", "=SUBTOTAL(109,B2:B7)"]],
    explain:
        "109 skips every hidden row, so Travel and Training are left out. With 9, SUBTOTAL skips rows a filter hides but still counts rows hidden by hand.",
    solution: [{ do: "press", key: "2" }],
};

const nested: PredictStep = {
    format: "predict",
    title: "Subtotals inside a total",
    task: "Each section has its own SUBTOTAL. The grand total covers the whole column, section totals included.",
    sheet: {
        rows: 9,
        cols: 2,
        cells: {
            A1: "Item",
            B1: "Cost",
            A2: "Coffee",
            B2: 120,
            A3: "Milk",
            B3: 45,
            A4: "Kitchen total",
            B4: "=SUBTOTAL(9,B2:B3)",
            A5: "Paper",
            B5: 60,
            A6: "Ink",
            B6: 85,
            A7: "Office total",
            B7: "=SUBTOTAL(9,B5:B6)",
            A9: "Grand total",
        },
        formats: { ...money([2, 3, 4, 5, 6, 7, 9]), A4: { bold: true }, A7: { bold: true } },
        widths: { A: 120, B: 100 },
        headers: ["A1:B1"],
        start: "B9",
    },
    question: "`B9` will hold `=SUBTOTAL(9,B2:B7)`. What does it show? Type the number.",
    answer: 310,
    answerFormat: cur,
    reveal: [["B9", "=SUBTOTAL(9,B2:B7)"]],
    explain:
        "SUBTOTAL leaves out other SUBTOTAL results in its range, so the section totals aren't counted twice. `SUM(B2:B7)` would show $620.00.",
    solution: [{ do: "type", text: "310" }],
};

const errors: GuidedStep = {
    format: "guided",
    title: "Total past an error",
    task: "One price is missing and shows #N/A, so a SUM fails. In `B8`, total the costs while skipping the error.",
    concept:
        "**AGGREGATE** takes a function number, an option and a range. Function 9 is SUM, and option 6 skips error values: `=AGGREGATE(9,6,B2:B6)`.",
    sheet: {
        rows: 8,
        cols: 2,
        cells: {
            A1: "Supplier",
            B1: "Cost",
            A2: "Beans",
            B2: 340,
            A3: "Cups",
            B3: 95,
            A4: "Lids",
            B4: "=NA()",
            A5: "Napkins",
            B5: 40,
            A6: "Syrups",
            B6: 128,
            A8: "Total",
        },
        formats: { ...money([2, 3, 4, 5, 6, 8]), A8: { bold: true } },
        widths: { A: 100, B: 100 },
        locked: ["A1:B6", "A8"],
        headers: ["A1:B1"],
        start: "B8",
    },
    start: "B8",
    cells: ["B8"],
    hints: [
        "SUM stops at the first error. AGGREGATE can skip it.",
        "Use function 9 for SUM and option 6 to skip errors.",
        "`=AGGREGATE(9,6,B2:B6)` in `B8`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "B8",
            functions: ["AGGREGATE"],
            messages: {
                function: {
                    lead: "`B8` works, but not with AGGREGATE.",
                    detail: "This step is about AGGREGATE. Try `=AGGREGATE(9,6,B2:B6)`.",
                },
            },
        },
        {
            kind: "value",
            cells: "B8",
            expect: { formula: "=AGGREGATE(9,6,B2:B6)" },
            formula: true,
            changes: [
                { set: { B4: 22 }, label: "the price for lids came in at $22.00" },
                { set: { B2: 360 }, label: "the beans cost changed to $360.00" },
            ],
            messages: {
                error: {
                    lead: "`B8` shows {value}.",
                    detail: "The error in `B4` passes through. Use option 6 so AGGREGATE skips it.",
                },
                wrong: {
                    lead: "`B8` shows {value}.",
                    detail: "It should be {expected}. Check the function number is 9 and the range is `B2:B6`.",
                },
            },
        },
    ],
    pass: {
        lead: "$603.00 without the lids.",
        detail: "When the price comes in, AGGREGATE adds it like any other.",
    },
    solution: [{ do: "enter", cell: "B8", text: "=AGGREGATE(9,6,B2:B6)" }],
};

export default defineExercise({
    slug: "subtotal-and-aggregate",
    title: "SUBTOTAL and AGGREGATE",
    description: "Totals that skip hidden rows, other subtotals and errors.",
    level: "stretch",
    minutes: 6,
    icon: "list-filter",
    access: "pro",
    format: "predict",
    steps: [hiddenRows, nested, errors],
});
