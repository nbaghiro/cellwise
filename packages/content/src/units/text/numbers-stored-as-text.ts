import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** Payments pasted from a bank export. The apostrophes keep two of them as text. */
const PAYMENTS: Readonly<Record<string, CellInput>> = {
    A1: "Payee",
    B1: "Amount",
    C1: "As number",
    A2: "Rent",
    B2: 1800,
    A3: "Payroll",
    B3: "'1250",
    A4: "Utilities",
    B4: 310,
    A5: "Insurance",
    B5: "'480",
    A6: "Supplies",
    B6: 390,
    A7: "Total",
    B7: "=SUM(B2:B6)",
};

const BANK: SheetSpec = {
    rows: 8,
    cols: 3,
    cells: PAYMENTS,
    formats: {
        ...Object.fromEntries(
            [2, 3, 4, 5, 6, 7].flatMap((r) => [
                [`B${R(r)}`, cur],
                [`C${R(r)}`, cur],
            ]),
        ),
        A7: { bold: true },
    },
    widths: { A: 100, B: 100, C: 110 },
    locked: ["A1:C1", "A2:B7", "A7"],
    headers: ["A1:C1"],
    start: "B7",
};

const skipped: PredictStep = {
    format: "predict",
    title: "What SUM leaves out",
    task: "The five payments add up to $4,230.00 on the bank statement. Two of them came in as text.",
    sheet: {
        ...BANK,
        cells: Object.fromEntries(Object.entries(PAYMENTS).filter(([a]) => a !== "B7")),
    },
    question: "What will `=SUM(B2:B6)` show in `B7`? Type the number.",
    answer: 2500,
    answerFormat: cur,
    reveal: [["B7", "=SUM(B2:B6)"]],
    explain:
        "SUM skips text, even text that looks like a number, so Payroll and Insurance are missing. In Excel, text numbers sit at the left of the cell and carry a small green triangle.",
    solution: [{ do: "type", text: "2500" }],
};

const convert: GuidedStep = {
    format: "guided",
    title: "Turn them into numbers",
    task: "In `C2`, turn the amount into a number with VALUE. Then fill it down to `C6` and total column `C` in `C7`.",
    concept:
        "**VALUE** reads text that looks like a number and returns the number. Real numbers pass through unchanged, so it's safe on the whole column.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: BANK,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7"],
    hints: [
        "VALUE takes one argument: the cell to read.",
        "Type `=VALUE(B2)` in `C2` and fill down to `C6`. Then add up `C2:C6` in `C7`.",
        "`=VALUE(B2)` filled down to `C6`, and `=SUM(C2:C6)` in `C7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: "=VALUE(B2)" },
            formula: true,
            changes: [{ set: { B3: "'1300" }, label: "Payroll changed to 1300, still as text" }],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "VALUE couldn't read that cell as a number. Check it reads column `B` in the same row.",
                },
            },
        },
        {
            kind: "value",
            cells: "C7",
            expect: { formula: "=SUM(C2:C6)" },
            formula: true,
            changes: [{ set: { B5: "'500" }, label: "Insurance changed to 500, still as text" }],
            messages: {
                empty: {
                    lead: "`C7` is empty.",
                    detail: "Total the converted amounts in `C2:C6`.",
                },
                wrong: {
                    lead: "`C7` shows {value}.",
                    detail: "It should be {expected}, the total of `C2:C6`.",
                },
            },
        },
    ],
    pass: {
        lead: "$4,230.00, the same as the statement.",
        detail: "Every amount in column `C` is a number now.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=VALUE(B2)" },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
        { do: "enter", cell: "C7", text: "=SUM(C2:C6)" },
    ],
};

/** A stock count where some entries were typed into cells formatted as text. */
const STOCK: SheetSpec = {
    rows: 8,
    cols: 4,
    cells: {
        A1: "Item",
        B1: "Qty",
        C1: "Price",
        D1: "Value",
        A2: "Notebook",
        B2: 40,
        C2: 4.5,
        A3: "Pens",
        B3: 120,
        C3: 1.2,
        A4: "Stapler",
        B4: "'18",
        C4: 8,
        A5: "Folders",
        B5: 60,
        C5: "'0.9",
        A6: "Tape",
        B6: 25,
        C6: 3.1,
        A7: "Total",
        B7: "=SUM(B2:B6)",
        C7: "=AVERAGE(C2:C6)",
        D2: "=B2*C2",
        D3: "=B3*C3",
        D4: "'=B4*C4",
        D5: "=B5*C5",
        D6: "=B6*C6",
        D7: "=SUM(D2:D6)",
    },
    formats: {
        ...Object.fromEntries(
            [2, 3, 4, 5, 6, 7].flatMap((r) => [
                [`C${R(r)}`, cur],
                [`D${R(r)}`, cur],
            ]),
        ),
        A7: { bold: true },
    },
    widths: { A: 100, D: 100 },
    headers: ["A1:D1"],
    locked: ["A1:D1", "A2:A7"],
    start: "B4",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "B4",
        symptom: "The total quantity is 18 short of the stock sheet.",
        checks: [{ kind: "value", cells: "B4", expect: 18 }],
        hint: "`B4` sits at the left of its cell, unlike the other quantities.",
        answer: "Type `18` into `B4` again so it's stored as a number.",
        why: "`B4` held the text 18, so SUM skipped it. Typed again as a number, it counts.",
    },
    {
        cell: "C5",
        symptom: "The average price looks too high.",
        checks: [{ kind: "value", cells: "C5", expect: 0.9 }],
        hint: "AVERAGE only counts numbers. Look for a price that isn't one.",
        answer: "Type `0.9` into `C5` again.",
        why: "AVERAGE skipped the text price in `C5`, so it averaged four prices instead of five.",
    },
    {
        cell: "D4",
        symptom: "The stapler's value shows its formula instead of an amount.",
        checks: [
            {
                kind: "value",
                cells: "D4",
                expect: { formula: "=B4*C4" },
                formula: true,
                changes: [{ set: { C4: 9 }, label: "the stapler's price changed to $9.00" }],
            },
        ],
        hint: "`D4` holds text that starts with an equals sign.",
        answer: "Enter `=B4*C4` in `D4` again.",
        why: "The formula was typed into a cell formatted as text, so Excel kept it as words. Entered again, it calculates.",
    },
];

const stock: FixStep = {
    format: "fix",
    title: "Fix the stock count",
    task: "Three problems were reported in this stock count. Each one comes from something stored as text. Find each cause and fix it.",
    sheet: STOCK,
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Every quantity and price is a number, and every value is calculated.",
    solution: [
        { do: "enter", cell: "B4", text: "18" },
        { do: "enter", cell: "C5", text: "0.9" },
        { do: "enter", cell: "D4", text: "=B4*C4" },
    ],
};

export default defineExercise({
    slug: "numbers-stored-as-text",
    title: "Numbers stored as text",
    description: "Why SUM skips some numbers, and how VALUE fixes them.",
    level: "stretch",
    minutes: 7,
    icon: "calculator",
    access: "pro",
    format: "fix",
    steps: [skipped, convert, stock],
});
