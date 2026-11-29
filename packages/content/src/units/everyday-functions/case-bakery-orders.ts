import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

type Entry = [string, CellInput];

const cur = { number: "currency" } as const;
const date = { number: "date" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const ORDER_ROWS: readonly (readonly [string, string, string, number, number])[] = [
    ["2026-03-02", "Café Rosa", "Croissant", 40, 1.8],
    ["2026-03-02", "Hill School", "Bread", 25, 3.5],
    ["2026-03-03", "Café Rosa", "Bread", 12, 3.5],
    ["2026-03-03", "Park Hotel", "Cake", 3, 24],
    ["2026-03-04", "Hill School", "Croissant", 60, 1.8],
    ["2026-03-05", "Park Hotel", "Croissant", 80, 1.8],
    ["2026-03-05", "Café Rosa", "Cake", 2, 24],
    ["2026-03-06", "Corner Deli", "Bread", 30, 3.5],
    ["2026-03-06", "Park Hotel", "Bread", 20, 3.5],
    ["2026-03-07", "Corner Deli", "Croissant", 35, 1.8],
];

/** A bakery's wholesale orders for one week. */
const ORDERS: SheetSpec = {
    sheets: [
        {
            name: "Orders",
            cells: {
                A1: "Date",
                B1: "Customer",
                C1: "Item",
                D1: "Qty",
                E1: "Price",
                F1: "Total",
                ...Object.fromEntries(
                    ORDER_ROWS.flatMap(([d, customer, item, qty, price], i): Entry[] => {
                        const r = R(i + 2);
                        return [
                            [`A${r}`, d],
                            [`B${r}`, customer],
                            [`C${r}`, item],
                            [`D${r}`, qty],
                            [`E${r}`, price],
                        ];
                    }),
                ),
                H1: "Item",
                I1: "Sales",
                H2: "Bread",
                H3: "Croissant",
                H4: "Cake",
                H6: "Orders over $100",
            },
            formats: {
                ...Object.fromEntries(rows.map((r) => [`A${R(r)}`, date])),
                ...Object.fromEntries(["E", "F"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
                ...Object.fromEntries([2, 3, 4].map((r) => [`I${R(r)}`, cur])),
            },
        },
    ],
    rows: 11,
    cols: 9,
    widths: { A: 100, B: 110, C: 90, H: 130 },
    locked: ["A1:F1", "A2:E11", "H1:I1", "H2:H4", "H6"],
    headers: ["A1:F1", "H1:I1"],
    start: "F2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Bakery orders",
    where: "Orders!A1",
    minutes: 15,
    text: "A bakery has sent you a week of wholesale orders. Total each order, sum the sales by item, count the big orders, fix the delivery sheet and check one of the owner's averages. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Formula challenge", "flask-conical"],
        ["Fix the sheet", "wrench"],
        ["Predict", "eye"],
    ],
    layout: "center",
};

const totals: GuidedStep = {
    format: "guided",
    title: "Order totals",
    task: "In `F2:F11`, work out each order's total: quantity times price.",
    start: "F2",
    cells: rows.map((r) => `F${R(r)}`),
    checks: [
        {
            kind: "value",
            cells: "F2:F11",
            expect: { formula: "=D2*E2" },
            formula: true,
            changes: [{ set: { D3: 30 }, label: "Hill School's bread order changed to 30" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Multiply that row's quantity by its price. The answer is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Park Hotel's croissants come to $144.00." },
    solution: [
        { do: "enter", cell: "F2", text: "=D2*E2" },
        { do: "select", range: "F2:F11" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const byItem: ChallengeStep = {
    format: "challenge",
    title: "Sales by item",
    task: "Fill `I2:I4` with the week's sales for each item named in column H.",
    sheet: "keep",
    start: "I2",
    cells: ["I2", "I3", "I4"],
    checks: [
        {
            kind: "value",
            cells: "I2:I4",
            expect: { formula: "=SUMIFS($F$2:$F$11,$C$2:$C$11,H2)" },
            formula: true,
            changes: [
                { set: { C4: "Cake" }, label: "Café Rosa's 3 March order changed to cake" },
                { set: { D9: 40 }, label: "Corner Deli's bread order changed to 40" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If `I2` is right, lock the ranges before filling down.",
                },
            },
        },
    ],
    pass: { lead: "Croissants made the most: $387.00." },
    solutions: [
        "=SUMIFS($F$2:$F$11,$C$2:$C$11,H2)",
        "=SUMIF($C$2:$C$11,H2,$F$2:$F$11)",
        "=SUMPRODUCT(($C$2:$C$11=H2)*$D$2:$D$11*$E$2:$E$11)",
    ],
    solution: [
        { do: "enter", cell: "I2", text: "=SUMIFS($F$2:$F$11,$C$2:$C$11,H2)" },
        { do: "select", range: "I2:I4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const bigOrders: ChallengeStep = {
    format: "challenge",
    title: "Big orders",
    task: "In `I6`, count the orders worth more than $100.00.",
    sheet: "keep",
    start: "I6",
    cells: ["I6"],
    checks: [
        {
            kind: "value",
            cells: "I6",
            expect: { formula: '=COUNTIFS(F2:F11,">100")' },
            formula: true,
            changes: [
                { set: { D2: 60 }, label: "Café Rosa's croissant order changed to 60" },
                { set: { D7: 50 }, label: "Park Hotel's croissant order dropped to 50" },
            ],
            messages: {
                wrong: {
                    lead: "`I6` shows {value}.",
                    detail: 'It should be {expected}. More than $100.00 is `">100"`.',
                },
            },
        },
    ],
    pass: { lead: "Three orders are over $100.00." },
    solutions: [
        '=COUNTIFS(F2:F11,">100")',
        '=COUNTIF(F2:F11,">100")',
        "=SUMPRODUCT(--(F2:F11>100))",
    ],
    solution: [{ do: "enter", cell: "I6", text: '=COUNTIFS(F2:F11,">100")' }],
};

const DELIVERY: SheetSpec = {
    rows: 8,
    cols: 8,
    cells: {
        A1: "Customer",
        B1: "Spend",
        C1: "Delivery",
        D1: "Invoice",
        G1: "Free over",
        H1: 50,
        G2: "Fee",
        H2: 4,
        A2: "Café Rosa",
        B2: 162,
        C2: "=IF(B2>$H$1,0,$H$2)",
        D2: "=B2+C2",
        A3: "Hill School",
        B3: 195.5,
        C3: "=IF(B3>$H$1,0,$H$2)",
        D3: "=B3+C3",
        A4: "Park Hotel",
        B4: 286,
        C4: "=IF(B4>$H$1,$H$2,0)",
        D4: "=B4+C4",
        A5: "Corner Deli",
        B5: 168,
        C5: "=IF(B5>$H$1,0,$H$2)",
        D5: "=B5+C5",
        A6: "Market Stall",
        B6: 38,
        C6: "=IF(B6>H6,0,H7)",
        D6: "=B6+C6",
        A7: "Total",
        D7: "=SUM(D2:D5)",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "D"].flatMap((c) => [2, 3, 4, 5, 6, 7].map((r) => [c + R(r), cur])),
        ),
        H1: cur,
        H2: cur,
        A7: { bold: true },
    },
    widths: { A: 110, G: 90 },
    locked: ["A1:D1", "A2:B6", "A7", "G1:H2"],
    headers: ["A1:D1", "G1:G2"],
    start: "C4",
};

const DELIVERY_ISSUES: readonly FixIssue[] = [
    {
        cell: "C4",
        symptom: "Park Hotel spent well over $50.00 and was still charged delivery.",
        checks: [
            {
                kind: "value",
                cells: "C4",
                expect: { formula: "=IF(B4>$H$1,0,$H$2)" },
                formula: true,
                changes: [{ set: { B4: 40 }, label: "Park Hotel's spend changed to $40.00" }],
            },
        ],
        why: "The two results were the wrong way round. IF shows the first one when the test is TRUE, so free delivery goes first.",
    },
    {
        cell: "C6",
        symptom: "Market Stall spent $38.00 but got free delivery.",
        checks: [
            {
                kind: "value",
                cells: "C6",
                expect: { formula: "=IF(B6>$H$1,0,$H$2)" },
                formula: true,
                changes: [{ set: { H1: 30 }, label: "free delivery now starts over $30.00" }],
            },
        ],
        why: "`C6` read `H6` and `H7`, which are empty. The references slid when the formula was copied, so they need `$`.",
    },
    {
        cell: "D7",
        symptom: "The invoice total leaves out the Market Stall.",
        checks: [
            {
                kind: "value",
                cells: "D7",
                expect: { formula: "=SUM(D2:D6)" },
                formula: true,
                changes: [{ set: { B6: 60 }, label: "Market Stall's spend changed to $60.00" }],
            },
        ],
        why: "The SUM stopped at row 5. A range one row short is easy to miss when a customer is added at the end.",
    },
];

const delivery: FixStep = {
    format: "fix",
    title: "Fix the delivery sheet",
    task: "Delivery is free over the amount in `H1` and costs the fee in `H2` otherwise. Three problems were reported. Find each one and fix it.",
    sheet: DELIVERY,
    issues: DELIVERY_ISSUES,
    checks: DELIVERY_ISSUES.flatMap((issue) => issue.checks),
    done: "Every customer pays the right delivery and the total covers all five.",
    solution: [
        { do: "enter", cell: "C4", text: "=IF(B4>$H$1,0,$H$2)" },
        { do: "enter", cell: "C6", text: "=IF(B6>$H$1,0,$H$2)" },
        { do: "enter", cell: "D7", text: "=SUM(D2:D6)" },
    ],
};

const average: PredictStep = {
    format: "predict",
    title: "Check the owner's average",
    task: "The owner logged croissants sold at the market stall. The stall was shut on Tuesday, so that day shows 0, and Wednesday's figure hasn't been entered.",
    sheet: {
        rows: 8,
        cols: 2,
        cells: {
            A1: "Day",
            B1: "Croissants",
            A2: "Mon",
            B2: 40,
            A3: "Tue",
            B3: 0,
            A4: "Wed",
            A5: "Thu",
            B5: 60,
            A6: "Fri",
            B6: 80,
            A8: "Average",
        },
        widths: { B: 100 },
        headers: ["A1:B1"],
        start: "B8",
    },
    question: "`B8` will hold `=AVERAGE(B2:B6)`. What does it show? Type the number.",
    answer: 45,
    reveal: [["B8", "=AVERAGE(B2:B6)"]],
    explain:
        'AVERAGE skips the empty cell but counts the 0, so it divides 180 by 4. To leave the closed day out, use `=AVERAGEIFS(B2:B6,B2:B6,">0")`, which gives 60.',
    solution: [{ do: "type", text: "45" }],
};

export default defineExercise({
    slug: "case-bakery-orders",
    title: "Case: Bakery orders",
    description: "A timed case on a bakery's orders.",
    level: "stretch",
    minutes: 15,
    icon: "croissant",
    access: "pro",
    format: "case",
    sheet: ORDERS,
    steps: [intro, totals, byItem, bigOrders, delivery, average],
});
