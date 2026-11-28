import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);

/** A café's month, week by week. */
const BOOKS: SheetSpec = {
    sheets: [
        {
            name: "Books",
            cells: {
                A1: "Week",
                B1: "Takings",
                C1: "Food costs",
                D1: "Wages",
                E1: "Profit",
                F1: "Margin",
                A2: "Week 1",
                B2: 6200,
                C2: 2050,
                D2: 2400,
                A3: "Week 2",
                B3: 5800,
                C3: 1930,
                D3: 2400,
                A4: "Week 3",
                B4: 6650,
                C4: 2210,
                D4: 2520,
                A5: "Week 4",
                B5: 7100,
                C5: 2390,
                D5: 2520,
                A6: "Month",
            },
            formats: {
                ...Object.fromEntries(
                    ["B", "C", "D", "E"].flatMap((c) =>
                        [2, 3, 4, 5, 6].map((r) => [c + R(r), cur]),
                    ),
                ),
                ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`F${R(r)}`, pct])),
                A6: { bold: true },
            },
        },
    ],
    rows: 7,
    cols: 6,
    widths: { A: 90, C: 100 },
    locked: ["A1:F1", "A2:D5", "A6"],
    headers: ["A1:F1"],
    start: "E2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Café books",
    where: "Books!A1",
    minutes: 15,
    text: "A café owner has handed you a month of takings and costs. Work out the profit, total the month, fix the card fee sheet and check one of the owner's formulas. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Fix the sheet", "wrench"],
        ["Predict", "eye"],
    ],
    layout: "center",
};

const profit: GuidedStep = {
    format: "guided",
    title: "Profit each week",
    task: "In `E2:E5`, work out each week's profit: takings less food costs and wages.",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    checks: [
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: "=B2-C2-D2" },
            formula: true,
            changes: [{ set: { D3: 3000 }, label: "week 2's wages changed to $3,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Take both costs off the takings. If you used brackets, check they cover the costs.",
                },
            },
        },
    ],
    pass: { lead: "Week 4 made $2,190.00." },
    solution: [
        { do: "enter", cell: "E2", text: "=B2-C2-D2" },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const month: GuidedStep = {
    format: "guided",
    title: "Total the month",
    task: "In `B6:E6`, total each column for the month.",
    sheet: "keep",
    start: "B6",
    cells: ["B6", "C6", "D6", "E6"],
    checks: [
        {
            kind: "value",
            cells: "B6:E6",
            expect: { formula: "=SUM(B2:B5)" },
            formula: true,
            changes: [{ set: { B2: 7000 }, label: "week 1's takings changed to $7,000.00" }],
        },
    ],
    pass: { lead: "The month made $7,330.00 profit." },
    solution: [
        { do: "enter", cell: "B6", text: "=SUM(B2:B5)" },
        { do: "select", range: "B6:E6" },
        { do: "keys", shortcut: "fillRight" },
    ],
};

const margin: GuidedStep = {
    format: "guided",
    title: "Margin",
    task: "In `F2:F6`, show profit as a share of takings for each week and for the month.",
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5", "F6"],
    checks: [
        {
            kind: "value",
            cells: "F2:F6",
            expect: { formula: "=E2/B2" },
            formula: true,
            changes: [{ set: { C4: 1500 }, label: "week 3's food costs changed to $1,500.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Divide that row's profit by its takings. The answer is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "The month's margin is 28.5%." },
    solution: [
        { do: "enter", cell: "F2", text: "=E2/B2" },
        { do: "select", range: "F2:F6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const FEES: SheetSpec = {
    rows: 10,
    cols: 8,
    cells: {
        A1: "Day",
        B1: "Card sales",
        C1: "Payments",
        D1: "Fee",
        E1: "Average sale",
        G1: "Fee rate",
        H1: 0.0175,
        A2: "Mon",
        B2: 820,
        C2: 64,
        A3: "Tue",
        B3: 760,
        C3: 61,
        A4: "Wed",
        B4: 905,
        C4: 70,
        A5: "Thu",
        B5: 980,
        C5: 75,
        A6: "Fri",
        B6: 1240,
        C6: 92,
        A7: "Sat",
        B7: 1385,
        C7: 101,
        A8: "Sun",
        B8: 0,
        C8: 0,
        A9: "Week",
        B9: "=SUM(B2:B8)",
        C9: 455,
        D9: "=SUM(D2:D8)",
        D2: "=B2*$H$1",
        D3: "=B3*$H$1",
        D4: "=B4*H3",
        D5: "=B5*$H$1",
        D6: "=B6*$H$1",
        D7: "=B7*$H$1",
        D8: "=B8*$H$1",
        E2: "=B2/C2",
        E3: "=B3/C3",
        E4: "=B4/C4",
        E5: "=B5/C5",
        E6: "=B6/C6",
        E7: "=B7/C7",
        E8: "=B8/C8",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "D", "E"].flatMap((c) => [2, 3, 4, 5, 6, 7, 8, 9].map((r) => [c + R(r), cur])),
        ),
        H1: pct,
        A9: { bold: true },
    },
    widths: { B: 100, E: 110 },
    headers: ["A1:E1", "G1"],
    locked: ["A1:H1", "A2:C8", "A9:B9"],
    start: "D4",
};

const FEE_ISSUES: readonly FixIssue[] = [
    {
        cell: "D4",
        symptom: "Wednesday's card fee is $0.00.",
        checks: [
            {
                kind: "value",
                cells: "D4",
                expect: { formula: "=B4*$H$1" },
                formula: true,
                changes: [{ set: { H1: 0.02 }, label: "the fee rate changed to 2%" }],
            },
        ],
        why: "`D4` read `H3`, an empty cell. The rate reference has to stay on `H1`.",
    },
    {
        cell: "E8",
        symptom:
            "The café is closed on Sundays, and Sunday's average sale shows #DIV/0!. Show **Closed** instead.",
        checks: [
            {
                kind: "value",
                cells: "E8",
                expect: { formula: '=IFERROR(B8/C8,"Closed")' },
                formula: true,
                changes: [
                    {
                        set: { B8: 300, C8: 20 },
                        label: "the café opened on Sunday and took $300.00",
                    },
                ],
            },
        ],
        why: "Sunday has no payments, so the division fails. IFERROR shows Closed until there's something to divide.",
    },
    {
        cell: "C9",
        symptom: "Tuesday's payments were corrected, but the week's count didn't change.",
        checks: [
            {
                kind: "value",
                cells: "C9",
                expect: { formula: "=SUM(C2:C8)" },
                formula: true,
                changes: [{ set: { C3: 70 }, label: "Tuesday's payments changed to 70" }],
            },
        ],
        why: "`C9` held a typed 455 from before the correction. A SUM keeps it in step.",
    },
];

const fees: FixStep = {
    format: "fix",
    title: "Fix the card fee sheet",
    task: "The owner's card fee sheet has three problems. Find each one and fix it. The fee rate is in `H1`.",
    sheet: FEES,
    issues: FEE_ISSUES,
    checks: FEE_ISSUES.flatMap((issue) => issue.checks),
    done: "Every fee reads the rate, Sunday says Closed and the week's count adds up.",
    solution: [
        { do: "enter", cell: "D4", text: "=B4*$H$1" },
        { do: "enter", cell: "E8", text: '=IFERROR(B8/C8,"Closed")' },
        { do: "enter", cell: "C9", text: "=SUM(C2:C8)" },
    ],
};

const ownerFormula: PredictStep = {
    format: "predict",
    title: "Check the owner's formula",
    task: "The owner wrote their own profit formula for the month in `E2`.",
    sheet: {
        rows: 3,
        cols: 5,
        cells: {
            A1: "Month",
            B1: "Takings",
            C1: "Food costs",
            D1: "Wages",
            E1: "Profit",
            A2: "This month",
            B2: 25750,
            C2: 8580,
            D2: 9840,
        },
        formats: { B2: cur, C2: cur, D2: cur, E2: cur },
        widths: { A: 100, C: 100 },
        headers: ["A1:E1"],
        start: "E2",
    },
    question: "`E2` will hold `=B2-C2+D2`. What number does it show?",
    answer: 27010,
    answerFormat: cur,
    reveal: [["E2", "=B2-C2+D2"]],
    explain:
        "Excel works left to right through + and -, so it takes off the food costs and then adds the wages back. Profit is `=B2-C2-D2`, or `=B2-(C2+D2)`, which gives $7,330.00.",
    solution: [{ do: "type", text: "27010" }],
};

export default defineExercise({
    slug: "case-cafe-books",
    title: "Case: Café books",
    description: "A timed case on a café's monthly books.",
    level: "stretch",
    minutes: 15,
    icon: "coffee",
    access: "pro",
    format: "case",
    sheet: BOOKS,
    steps: [intro, profit, month, margin, fees, ownerFormula],
});
