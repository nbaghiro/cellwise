import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6, 7, 8];

const BUDGET: SheetSpec = {
    rows: 9,
    cols: 8,
    cells: {
        A1: "Category",
        B1: "Budget",
        C1: "Spent",
        D1: "Left",
        E1: "With contingency",
        G1: "Contingency",
        H1: 0.1,
        A2: "Venue",
        B2: 2500,
        C2: 2500,
        A3: "Catering",
        B3: 1800,
        C3: 1720,
        A4: "Drinks",
        B4: 900,
        C4: 640,
        A5: "Decorations",
        B5: 400,
        C5: 385,
        A6: "Music",
        B6: 600,
        C6: 600,
        A7: "Printing",
        B7: 350,
        C7: 310,
        A8: "Total",
        D2: "=B2-C2",
        D3: 150,
        D4: "=B4-C4",
        D5: "=B5-C5",
        D6: "=B6-C6",
        D7: "=B7-C7",
        E2: "=B2*(1+$H$1)",
        E3: "=B3*(1+$H$1)",
        E4: "=B4*(1+$H$1)",
        E5: "=B5*1+$H$1",
        E6: "=B6*(1+H2)",
        E7: "=B7*(1+$H$1)",
        B8: "=SUM(B2:B7)",
        C8: "=SUM(C2:C6)",
        D8: "=SUM(D2:D7)",
        E8: "=SUM(E2:E7)",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "D", "E"].flatMap((c) => rows.map((r) => [c + R(r), cur])),
        ),
        H1: { number: "percent" },
        A8: { bold: true },
    },
    widths: { A: 110, E: 130, G: 100 },
    headers: ["A1:E1", "G1"],
    locked: ["A1:H1", "A2:C7", "A8:B8"],
    start: "D3",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "D3",
        symptom: "Catering's spending went up to $1,720.00, but Left still says $150.00.",
        checks: [
            {
                kind: "value",
                cells: "D3",
                expect: { formula: "=B3-C3" },
                formula: true,
                changes: [{ set: { C3: 1000 }, label: "catering spending changed to $1,000.00" }],
            },
        ],
        hint: "Select `D3` and compare the formula bar with `D4`'s.",
        answer: "`=B3-C3`",
        why: "`D3` held a typed 150 from an earlier version, so it never changed. A formula keeps it in step with the spending.",
    },
    {
        cell: "C8",
        symptom: "Total spent is $310.00 less than the receipts add up to.",
        checks: [
            {
                kind: "value",
                cells: "C8",
                expect: { formula: "=SUM(C2:C7)" },
                formula: true,
                changes: [{ set: { C7: 500 }, label: "printing spending changed to $500.00" }],
            },
        ],
        hint: "Compare the range in `C8` with the one in `B8`.",
        answer: "`=SUM(C2:C7)`",
        why: "The SUM stopped at row 6, so Printing was left out. A range one row short is easy to miss when a row is added at the end.",
    },
    {
        cell: "E5",
        symptom: "Decorations with contingency is only 10 cents more than its budget.",
        checks: [
            {
                kind: "value",
                cells: "E5",
                expect: { formula: "=B5*(1+$H$1)" },
                formula: true,
                changes: [{ set: { H1: 0.2 }, label: "the contingency changed to 20%" }],
            },
        ],
        hint: "`E5` has the same parts as `E4` but no brackets. Which part does Excel work out first?",
        answer: "`=B5*(1+$H$1)`",
        why: "Without brackets Excel multiplies first, so it added 0.1 to the budget instead of 10%.",
    },
    {
        cell: "E6",
        symptom: "Music shows no contingency at all.",
        checks: [
            {
                kind: "value",
                cells: "E6",
                expect: { formula: "=B6*(1+$H$1)" },
                formula: true,
                changes: [{ set: { H1: 0.2 }, label: "the contingency changed to 20%" }],
            },
        ],
        hint: "`E6` reads `H2`, which is empty. The rate is in `H1`.",
        answer: "`=B6*(1+$H$1)`",
        why: "The rate reference slid down a row when the formula was copied. `$H$1` keeps it on the rate.",
    },
];

const fix: FixStep = {
    format: "fix",
    title: "Fix the event budget",
    task: "Four problems were reported in this event budget. Find each cause and fix it. The contingency rate is in `H1`.",
    sheet: BUDGET,
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Every total adds up, the contingency is right on every row and nothing is typed where a formula belongs.",
    solution: [
        { do: "enter", cell: "D3", text: "=B3-C3" },
        { do: "enter", cell: "C8", text: "=SUM(C2:C7)" },
        { do: "enter", cell: "E5", text: "=B5*(1+$H$1)" },
        { do: "enter", cell: "E6", text: "=B6*(1+$H$1)" },
    ],
};

export default defineExercise({
    slug: "fix-the-budget",
    title: "Fix the budget",
    description: "Find and fix four broken formulas.",
    level: "stretch",
    minutes: 7,
    icon: "wrench",
    access: "pro",
    format: "fix",
    steps: [fix],
});
