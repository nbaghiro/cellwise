import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (r: number) => String(r);

const COSTS: SheetSpec = {
    rows: 9,
    cols: 3,
    cells: {
        A1: "Cost",
        B1: "Amount",
        A2: "Rent",
        B2: 1800,
        A3: "Power",
        B3: 240,
        A4: "Internet",
        B4: 85,
        A5: "Cleaning",
        B5: 320,
        A6: "Insurance",
        B6: 150,
        A7: "Total",
        B7: "=SUM(B2:B6)",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => [`B${R(r)}`, cur])),
        A7: { bold: true },
        A8: { bold: true },
    },
    widths: { A: 110, B: 100 },
    locked: ["A1:B7"],
    headers: ["A1:B1"],
    start: "B7",
};

const insert: PredictStep = {
    format: "predict",
    title: "Insert a row inside a range",
    task: "`B7` totals `B2:B6`. You right-click the row 4 heading and choose Insert, which puts a new empty row above Internet.",
    start: "B7",
    question: "The total moves down to `B8`. What formula does it hold now?",
    options: ["=SUM(B2:B6)", "=SUM(B2:B7)", "=SUM(B3:B7)", "#REF!"],
    answer: 1,
    explain:
        "A row inserted inside a range makes the range one row longer, so the total still covers every cost: `=SUM(B2:B7)`. Excel only does this for rows inside the range, which is why the next step matters.",
    solution: [{ do: "press", key: "2" }],
};

const below: GuidedStep = {
    format: "guided",
    title: "Add a row below the range",
    task: "A colleague added Courier in row 7, under the last cost. The total in `B8` still reads `B2:B6`. Fix it so the courier cost counts.",
    concept:
        "A row added below the last row of a range sits outside it, so formulas that read the range ignore it. Inserting rows inside the range, above the total, avoids the problem.",
    sheet: {
        ...COSTS,
        cells: {
            ...COSTS.cells,
            A7: "Courier",
            B7: 95,
            A8: "Total",
            B8: "=SUM(B2:B6)",
        },
        formats: { ...COSTS.formats, A7: {} },
        locked: ["A1:B7", "A8"],
        start: "B8",
    },
    start: "B8",
    cells: ["B8"],
    hints: [
        "Select `B8` and look at the range in the formula bar.",
        "The range stops at row 6, but Courier is in row 7.",
        "`=SUM(B2:B7)` in `B8`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B8",
            expect: { formula: "=SUM(B2:B7)" },
            formula: true,
            changes: [{ set: { B7: 200 }, label: "the courier cost changed to $200.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "The total should cover every cost from `B2` to `B7`.",
                },
            },
        },
    ],
    pass: { lead: "Costs come to $2,690.00, courier included." },
    solution: [{ do: "enter", cell: "B8", text: "=SUM(B2:B7)" }],
};

const cells: PredictStep = {
    format: "predict",
    title: "Insert cells, not a row",
    task: "You select `B3:C3`, choose Insert, then Insert Cells, and pick Shift cells down.",
    sheet: {
        rows: 6,
        cols: 3,
        cells: {
            A1: "Name",
            B1: "Team",
            C1: "Phone",
            A2: "Ana",
            B2: "Sales",
            C2: "555-0101",
            A3: "Ben",
            B3: "Support",
            C3: "555-0102",
            A4: "Chen",
            B4: "Sales",
            C4: "555-0103",
        },
        widths: { A: 80, B: 90, C: 100 },
        locked: ["A1:C5"],
        headers: ["A1:C1"],
        start: "B3",
    },
    start: "B3",
    question: "Where do Ben's team and phone end up?",
    options: [
        "Row 4, while Ben's name stays in row 3",
        "Row 4, with Ben's name",
        "Row 3, unchanged",
        "They're deleted",
    ],
    answer: 0,
    explain:
        "Inserting cells moves only the selected columns. Column A stays put, so Ben's name is now on a different row from his team and phone. When a row's data belongs together, insert an entire row instead.",
    solution: [{ do: "press", key: "1" }],
};

const hidden: PredictStep = {
    format: "predict",
    title: "Hide and group",
    task: "Before a meeting you select rows 3 to 5, choose Data, then Group, and click the minus button to collapse them.",
    sheet: { ...COSTS, hidden: { Sheet1: [3, 4, 5] } },
    start: "B7",
    question: "What does the total in `B7` show now?",
    options: ["$2,595.00", "$1,950.00", "#REF!", "$645.00"],
    answer: 0,
    explain:
        "Collapsing a group hides its rows, and hiding changes only what you see. `=SUM(B2:B6)` still reads rows 3 to 5, so the total stays $2,595.00. The plus button shows them again; deleting them would change the total.",
    solution: [{ do: "press", key: "1" }],
};

const sheets: PredictStep = {
    format: "predict",
    title: "Delete a sheet a formula reads",
    task: "The Summary sheet reads its total from the Feb sheet. You right-click the Feb tab and delete it.",
    sheet: {
        sheets: [
            {
                name: "Summary",
                cells: { A1: "Month", B1: "Total", A2: "Feb", B2: "=Feb!B7" },
                formats: { B2: cur },
            },
            {
                name: "Feb",
                cells: { ...COSTS.cells },
                ...(COSTS.formats ? { formats: COSTS.formats } : {}),
            },
        ],
        rows: 8,
        cols: 3,
        widths: { A: 110, B: 100 },
        locked: ["Summary!A1:B2", "Feb!A1:B7"],
        headers: ["Summary!A1:B1", "Feb!A1:B1"],
        start: "B2",
    },
    start: "B2",
    question: "What does `Summary!B2` show after Feb is deleted?",
    options: ["#REF!", "$2,595.00", "$0.00", "#NAME?"],
    answer: 0,
    explain:
        "The sheet the formula pointed at no longer exists, so Excel replaces the reference with #REF!. Undo brings the sheet back. Hide a sheet instead of deleting it when other sheets still read it.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "rows-columns-sheets",
    title: "Rows, columns, sheets",
    description: "Insert, hide and group without breaking anything.",
    level: "stretch",
    minutes: 6,
    icon: "rows-3",
    access: "free",
    format: "guided",
    sheet: COSTS,
    steps: [insert, below, cells, hidden, sheets],
});
