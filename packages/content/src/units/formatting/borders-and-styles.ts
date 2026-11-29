import type { SheetSpec } from "@cellwise/exercises";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { CellStyle, FormatStep } from "@cellwise/exercises/formats/format";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const BUDGET: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Category",
        B1: "Budget",
        C1: "Actual",
        A2: "Rent",
        B2: 1800,
        C2: 1800,
        A3: "Utilities",
        B3: 240,
        C3: 262.4,
        A4: "Groceries",
        B4: 650,
        C4: 598.15,
        A5: "Transport",
        B5: 180,
        C5: 204.6,
        A6: "Total",
        B6: "=SUM(B2:B5)",
        C6: "=SUM(C2:C5)",
    },
    widths: { A: 110, B: 100, C: 100 },
    start: "A1",
};

const MONEY = ["B", "C"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => `${c}${String(r)}`));

const TARGET: Readonly<Record<string, CellStyle>> = {
    ...Object.fromEntries(MONEY.map((a) => [a, cur])),
    ...Object.fromEntries(["A1", "B1", "C1", "A6"].map((a) => [a, { bold: true }])),
    B6: { bold: true, number: "currency" },
    C6: { bold: true, number: "currency" },
};

const totals: FormatStep = {
    format: "format",
    title: "Headers and a total row",
    task: "Make `A1:C6` match the target: bold headers, every amount as currency and a bold total row.",
    sheet: BUDGET,
    compare: "A1:C6",
    target: TARGET,
    keys: [
        ["Bold", "[[bold]]"],
        ["Currency", "[[currency]]"],
    ],
    checks: [
        { kind: "format", cells: "B2:C6", number: "currency" },
        { kind: "format", cells: "A1:C1", bold: true },
        { kind: "format", cells: "A6:C6", bold: true },
    ],
    done: {
        lead: "Matches the target.",
        detail: "Bold marks where the table starts and where it adds up.",
    },
    pass: {
        lead: "Matches the target.",
        detail: "Bold marks where the table starts and where it adds up.",
    },
    solution: [
        { do: "select", range: "B2:C6" },
        { do: "keys", shortcut: "currency" },
        { do: "select", range: "A1:C1" },
        { do: "keys", shortcut: "bold" },
        { do: "select", range: "A6:C6" },
        { do: "keys", shortcut: "bold" },
    ],
};

const totalBorder: ChoiceStep = {
    format: "choice",
    title: "The border under a total",
    cols: 1,
    task: "In financial reports, the row that adds up a column has its own border so readers can find it without reading every label.",
    question: "Which border is the convention for a total row?",
    options: [
        {
            label: "A thin top border and a double bottom border",
            why: "The top line separates the total from the figures it adds, and the double line says the sum is final.",
        },
        {
            label: "A thick box round every cell",
            why: "Boxing every cell makes the total look like any other row.",
        },
        {
            label: "All borders on the whole table",
            why: "A grid of lines is harder to read than a few that mark structure.",
        },
    ],
    answer: 0,
    explain:
        "Select the total row and use Home > Borders > Top and Double Bottom Border. Leave the rows above without borders, so the lines that are there mean something.",
    hints: [
        "One line separates the total from the figures above it.",
        "Accounting style marks a final sum with two lines.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const LOAN_ROWS = [
    ["Loan", "Value"],
    ["Amount", "$25,000"],
    ["Rate", "6.5%"],
    ["Years", "5"],
    ["Payment", "$489.15"],
];

const inputs: ChoiceStep = {
    format: "choice",
    title: "Mark the inputs",
    cols: 3,
    task: "A loan calculator works out the monthly payment from the amount, rate and years someone types in. You want a light fill on the cells people are meant to change.",
    question: "Which cells get the fill?",
    options: [
        {
            label: "B2:B4",
            visual: { kind: "range", rows: LOAN_ROWS, highlight: [1, 1, 3, 1] },
            why: "The amount, rate and years are typed in, so they're the inputs.",
        },
        {
            label: "B5",
            visual: { kind: "range", rows: LOAN_ROWS, highlight: [4, 1, 4, 1], color: 2 },
            why: "The payment is a formula. Typing over it would break the calculator.",
        },
        {
            label: "B2:B5",
            visual: { kind: "range", rows: LOAN_ROWS, highlight: [1, 1, 4, 1], color: 3 },
            why: "That includes the payment formula, which people shouldn't change.",
        },
    ],
    answer: 0,
    explain:
        "Fill only the cells people type into. Then a glance shows where to type, and the formulas stay unfilled so nobody types over them.",
    hints: ["One of these cells holds a formula.", "Inputs are the values someone types in."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "borders-and-styles",
    title: "Borders and styles",
    description: "Totals rows and input cells that look the part.",
    level: "core",
    minutes: 5,
    icon: "frame",
    access: "free",
    format: "format",
    steps: [totals, totalBorder, inputs],
});
