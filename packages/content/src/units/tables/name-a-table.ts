import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { ExamTaskStep } from "@cellwise/exercises/formats/exam-task";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5, 6];
const R = (row: number) => String(row);

const ORDERS: Readonly<Record<string, CellInput>> = {
    A1: "Order",
    B1: "Customer",
    C1: "Amount",
    A2: "SO-1041",
    B2: "Harbour Cafe",
    C2: 420,
    A3: "SO-1042",
    B3: "Lindqvist Ltd",
    C3: 1280,
    A4: "SO-1043",
    B4: "Park Dental",
    C4: 315,
    A5: "SO-1044",
    B5: "Harbour Cafe",
    C5: 760,
    A6: "SO-1045",
    B6: "Ortiz Studio",
    C6: 2140,
};

/** Five orders in a table already renamed Orders. */
const sheet = (cells: Readonly<Record<string, CellInput>>, start: string): SheetSpec => ({
    rows: 7,
    cols: 6,
    cells: { ...ORDERS, ...cells },
    formats: { ...Object.fromEntries(rows.map((r) => [`C${R(r)}`, cur])), F2: cur },
    tables: [{ name: "Orders", range: "A1:C6" }],
    widths: { A: 84, B: 120, C: 96, E: 72, F: 110 },
    locked: ["A1:C6", "E2:E3"],
    headers: ["A1:C1"],
    start,
});

const ADDRESSES = "(^|[^A-Za-z0-9_])\\$?[A-C]\\$?[0-9]";

const valid: ChoiceStep = {
    format: "choice",
    title: "A name Excel accepts",
    task: "Your new table is called Table1. A clearer name makes every formula that uses it easier to read.",
    question: "Which of these can a table be called?",
    options: [
        {
            label: "Sales 2026",
            why: "Table names can't contain spaces. `Sales_2026` would work.",
        },
        {
            label: "2026Sales",
            why: "A table name has to start with a letter, an underscore or a backslash.",
        },
        { label: "Sales2026", why: "It starts with a letter and has no spaces." },
        {
            label: "Q1",
            why: "`Q1` is already a cell address, so Excel won't take it as a name.",
        },
    ],
    answer: 2,
    explain:
        "Table names start with a letter or an underscore, have no spaces and can't look like a cell address. Rename a table in the Table Name box on the Table Design tab.",
    hints: [
        "Three of these break a naming rule.",
        "Look for a space, a name that starts with a digit and one that is already a cell address.",
    ],
    solution: [{ do: "press", key: "3" }],
};

const follow: PredictStep = {
    format: "predict",
    title: "Formulas follow the new name",
    task: "`F2` totals the amounts with `=SUM(Table1[Amount])`. Then you rename Table1 to **Orders**.",
    sheet: sheet({ E2: "Total" }, "F2"),
    question: "What does `F2` hold after the rename?",
    options: ["=SUM(Table1[Amount])", "=SUM(Orders[Amount])", "#REF!", "=SUM(C2:C6)"],
    answer: 1,
    reveal: [["F2", "=SUM(Orders[Amount])"]],
    showFormulas: true,
    explain:
        "Excel updates every formula that uses the table, so nothing breaks and `F2` now says which table it reads.",
    solution: [{ do: "press", key: "2" }],
};

const rename: ExamTaskStep = {
    format: "exam-task",
    title: "Rename it",
    objective: "Create and format tables",
    task: "The orders table is still called Table1. Rename it `Orders`.",
    concept:
        "Click in the table and the Table name box appears on the ribbon. Type the new name and press Enter.",
    sheet: {
        ...sheet({}, "B3"),
        tables: [{ name: "Table1", range: "A1:C6" }],
    },
    tabs: ["Format", "Home"],
    start: "B3",
    checks: [
        {
            kind: "table",
            name: "Orders",
            messages: {
                missing: {
                    lead: "There's no table called Orders yet.",
                    detail: "Click in the table, type Orders in the Table name box and press Enter.",
                },
            },
        },
    ],
    hints: [
        "Select any cell in the table. The Table name box shows Table1.",
        "Type `Orders` in the Table name box, then press Enter.",
    ],
    pass: {
        lead: "The table is called Orders.",
        detail: "Formulas that used Table1 now read Orders.",
    },
    solution: [
        { do: "select", range: "B3" },
        { do: "click", testid: "ribbon-table-name" },
        { do: "type", text: "Orders" },
        { do: "press", key: "Enter" },
    ],
};

const use: GuidedStep = {
    format: "guided",
    title: "Use the name",
    task: "In `F2`, total the Amount column of the Orders table. In `F3`, count the orders with COUNTA on the Order column.",
    concept:
        "Write the table's name, then the column in square brackets: `Orders[Amount]`. The formula reads like a sentence and grows with the table.",
    sheet: sheet({ E2: "Total", E3: "Orders" }, "F2"),
    start: "F2",
    cells: ["F2", "F3"],
    hints: [
        "Both formulas start with the table's name, Orders.",
        "`Orders[Amount]` is the Amount column and `Orders[Order]` is the Order column.",
        "`=SUM(Orders[Amount])` in `F2` and `=COUNTA(Orders[Order])` in `F3`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2",
            expect: { formula: "=SUM(Orders[Amount])" },
            formula: true,
            changes: [{ set: { C3: 1500 }, label: "order SO-1042 changed to $1,500.00" }],
            messages: {
                empty: { lead: "`F2` is empty.", detail: "Total `Orders[Amount]` with SUM." },
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: "It should total the Amount column.",
                },
            },
        },
        {
            kind: "value",
            cells: "F3",
            expect: { formula: "=COUNTA(Orders[Order])" },
            formula: true,
            messages: {
                empty: { lead: "`F3` is empty.", detail: "Count `Orders[Order]` with COUNTA." },
                wrong: {
                    lead: "`F3` shows {value}.",
                    detail: "Count the order numbers in the Order column.",
                },
            },
        },
        {
            kind: "formula",
            cells: "F3",
            functions: ["COUNTA"],
        },
        {
            kind: "formula",
            cells: "F2:F3",
            banned: [
                {
                    pattern: ADDRESSES,
                    flags: "i",
                    message: {
                        lead: "{cell} uses cell addresses.",
                        detail: "Use the table's name instead, such as `Orders[Amount]`.",
                    },
                },
            ],
        },
    ],
    pass: { lead: "$4,915.00 across 5 orders.", detail: "Add an order and both follow it." },
    solution: [
        { do: "enter", cell: "F2", text: "=SUM(Orders[Amount])" },
        { do: "enter", cell: "F3", text: "=COUNTA(Orders[Order])" },
    ],
};

export default defineExercise({
    slug: "name-a-table",
    title: "Name a table",
    description: "Give a table a name that says what it holds.",
    level: "starter",
    minutes: 4,
    icon: "sticky-note",
    access: "pro",
    format: "guided",
    steps: [valid, rename, follow, use],
});
