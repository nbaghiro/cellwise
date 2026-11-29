import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5, 6, 7];
const R = (row: number) => String(row);

const ITEMS: Readonly<Record<string, CellInput>> = {
    A1: "Item",
    B1: "Price",
    C1: "Qty",
    D1: "Total",
    A2: "Notebook",
    B2: 4.5,
    C2: 12,
    A3: "Pens",
    B3: 1.2,
    C3: 40,
    A4: "Stapler",
    B4: 8,
    C4: 3,
    A5: "Folders",
    B5: 2.75,
    C5: 20,
    A6: "Tape",
    B6: 3.1,
    C6: 15,
    A7: "Markers",
    B7: 6.4,
    C7: 5,
};

const TOTALS = Object.fromEntries(rows.map((r) => [`D${R(r)}`, "=[@Price]*[@Qty]"]));
const reveal = (from: number): (readonly [string, string])[] =>
    rows.filter((r) => r >= from).map((r) => [`D${R(r)}`, "=[@Price]*[@Qty]"]);

/** The order as a table called Orders, with or without its Total formulas. */
const orders = (cells: Readonly<Record<string, CellInput>>, start: string): SheetSpec => ({
    rows: 8,
    cols: 4,
    cells: { ...ITEMS, ...cells },
    formats: Object.fromEntries(["B", "D"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
    tables: [{ name: "Orders", range: "A1:D7" }],
    widths: { A: 100 },
    headers: ["A1:D1"],
    start,
});

const spread: PredictStep = {
    format: "predict",
    title: "Type one formula",
    task: "The Total column of the Orders table is empty.",
    sheet: orders({}, "D2"),
    question: "You type `=[@Price]*[@Qty]` in `D2` and press Enter. What happens in `D3:D7`?",
    options: [
        "Nothing until you fill it down",
        "Excel fills the same formula into every row",
        "They copy the value from D2",
        "They show #VALUE!",
    ],
    answer: 1,
    reveal: reveal(2),
    showFormulas: true,
    explain:
        "A formula typed into an empty table column becomes a calculated column. Excel fills it into every row, and into new rows as the table grows. Each row reads its own Price and Qty.",
    solution: [{ do: "press", key: "2" }],
};

const oneRow: PredictStep = {
    format: "predict",
    title: "Read one row",
    task: "Every row of the Total column holds `=[@Price]*[@Qty]`.",
    sheet: orders(TOTALS, "D6"),
    question: "What does `D6` show?",
    answer: 46.5,
    answerFormat: cur,
    explain: "`[@Price]` and `[@Qty]` read row 6, the tape: $3.10 times 15 is $46.50.",
    solution: [{ do: "type", text: "46.5" }],
};

const overwrite: PredictStep = {
    format: "predict",
    title: "Type over one cell",
    task: "Someone types 50 over the formula in `D4`.",
    sheet: orders(TOTALS, "D4"),
    question: "What does Excel do with the rest of the column?",
    options: [
        "Changes every row to 50",
        "Keeps the formula in the other rows and flags D4",
        "Turns the column back into plain values",
        "Puts the formula back in D4",
    ],
    answer: 1,
    reveal: [["D4", "50"]],
    showFormulas: true,
    explain:
        "The other rows keep their formula. Excel marks `D4` with a small green triangle because it doesn't match the rest of the column, so a typed-over total is easy to spot.",
    solution: [{ do: "press", key: "2" }],
};

const withTax: GuidedStep = {
    format: "guided",
    title: "Add a calculated column",
    task: "In `E2`, add the tax to the row's total: `[@Total]` times one plus the rate in `H1`. Lock the rate with $, then fill down to `E7`.",
    concept:
        "Column names and ordinary references mix freely. `[@Total]` reads this row, and `$H$1` reads the same rate cell from every row.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: {
        ...orders({ ...TOTALS, E1: "With tax", G1: "Tax rate", H1: 0.08 }, "E2"),
        cols: 8,
        formats: {
            ...Object.fromEntries(["B", "D", "E"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
            H1: { number: "percent" },
        },
        tables: [{ name: "Orders", range: "A1:E7" }],
        widths: { A: 100, E: 96, G: 80 },
        locked: ["A1:E1", "A2:D7", "G1:H1"],
        headers: ["A1:E1"],
    },
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6", "E7"],
    hints: [
        "One plus the rate, times this row's total.",
        "`=[@Total]*(1+H1)`, then press [[cycleRef]] on `H1` so it reads `$H$1`.",
        "`=[@Total]*(1+$H$1)` in `E2`, then select `E2:E7` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E7",
            expect: { formula: "=[@Total]*(1+$H$1)" },
            formula: true,
            changes: [{ set: { H1: 0.1 }, label: "the tax rate changed to 10%" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If only `E2` is right, lock the rate with $.",
                },
            },
        },
        {
            kind: "formula",
            cells: "E2:E7",
            noNumbers: [0.08, 1.08],
            refs: [{ ref: "H1", style: "absolute" }],
            banned: [
                {
                    pattern: "(^|[^A-Za-z0-9_])\\$?[A-D]\\$?[0-9]",
                    flags: "i",
                    message: {
                        lead: "{cell} reads the total by address.",
                        detail: "Use `[@Total]` for this row's total.",
                    },
                },
            ],
        },
    ],
    pass: {
        lead: "Notebooks come to $58.32 with tax.",
        detail: "Change the rate in `H1` and the whole column follows.",
    },
    solution: [
        { do: "enter", cell: "E2", text: "=[@Total]*(1+$H$1)" },
        { do: "select", range: "E2:E7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "calculated-columns",
    title: "Calculated columns",
    description: "One formula that fills a whole table column.",
    level: "core",
    minutes: 5,
    icon: "columns-2",
    access: "pro",
    format: "predict",
    steps: [spread, oneRow, overwrite, withTax],
});
