import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

/** A stationery order with no subtotal column. */
const ORDER: SheetSpec = {
    rows: 7,
    cols: 7,
    cells: {
        A1: "Item",
        B1: "Qty",
        C1: "Price",
        D1: "Category",
        A2: "Notebook",
        B2: 12,
        C2: 4.5,
        D2: "Paper",
        A3: "Pens",
        B3: 40,
        C3: 1.2,
        D3: "Desk",
        A4: "Stapler",
        B4: 3,
        C4: 8,
        D4: "Desk",
        A5: "Folders",
        B5: 20,
        C5: 2.75,
        D5: "Paper",
        A6: "Tape",
        B6: 15,
        C6: 3.1,
        D6: "Desk",
        F1: "Order total",
        F2: "Paper items",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`C${R(r)}`, cur])),
        G1: cur,
        G2: cur,
    },
    widths: { A: 100, D: 90, F: 110, G: 100 },
    locked: ["A1:D6", "F1:F2"],
    headers: ["A1:D1"],
    start: "G1",
};

const total: ChallengeStep = {
    format: "challenge",
    title: "Total without a helper column",
    task: "In `G1`, work out the order total: each quantity times its price, all added up. There's no subtotal column, so do it in one formula.",
    concept:
        "**SUMPRODUCT** multiplies its ranges row by row and adds the results: `=SUMPRODUCT(B2:B6,C2:C6)` is `B2*C2+B3*C3+...` down to row 6.",
    start: "G1",
    cells: ["G1"],
    hints: [
        "You want quantity times price for every row, then the sum of those.",
        "SUMPRODUCT takes the two ranges, separated by a comma.",
        "`=SUMPRODUCT(B2:B6,C2:C6)`",
    ],
    checks: [
        {
            kind: "value",
            cells: "G1",
            expect: { formula: "=SUMPRODUCT(B2:B6,C2:C6)" },
            formula: true,
            changes: [
                { set: { C3: 1.5 }, label: "the price of pens changed to $1.50" },
                { set: { B5: 10 }, label: "the folder order dropped to 10" },
            ],
            messages: {
                wrong: {
                    lead: "`G1` shows {value}.",
                    detail: "It should be {expected}. Multiply quantity by price on each row, then add.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ["=SUMPRODUCT(B2:B6,C2:C6)", "=SUM(B2:B6*C2:C6)", "=SUMPRODUCT(B2:B6*C2:C6)"],
    solution: [{ do: "enter", cell: "G1", text: "=SUMPRODUCT(B2:B6,C2:C6)" }],
};

const paper: ChallengeStep = {
    format: "challenge",
    title: "Only the paper",
    task: "In `G2`, total only the rows whose category is Paper.",
    concept:
        '`(D2:D6="Paper")` gives TRUE or FALSE for each row, and in a calculation TRUE counts as 1 and FALSE as 0. Multiply it in and the other rows add nothing.',
    sheet: "keep",
    start: "G2",
    cells: ["G2"],
    hints: [
        'Compare the category column with "Paper" and multiply the result by quantity and price.',
        'Inside SUMPRODUCT, write `(D2:D6="Paper")*B2:B6*C2:C6`.',
        '`=SUMPRODUCT((D2:D6="Paper")*B2:B6*C2:C6)`',
    ],
    checks: [
        {
            kind: "value",
            cells: "G2",
            expect: { formula: '=SUMPRODUCT((D2:D6="Paper")*B2:B6*C2:C6)' },
            formula: true,
            changes: [
                {
                    set: { D3: "Paper" },
                    label: "pens moved to the Paper category",
                    tip: "Adding the Paper rows by hand only works for today's categories. Test column D in the formula.",
                },
                { set: { C2: 5 }, label: "the notebook price changed to $5.00" },
            ],
            messages: {
                wrong: {
                    lead: "`G2` shows {value}.",
                    detail: "It should be {expected}, the notebooks and folders only.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=SUMPRODUCT((D2:D6="Paper")*B2:B6*C2:C6)',
        '=SUMPRODUCT(--(D2:D6="Paper"),B2:B6,C2:C6)',
        '=SUM(IF(D2:D6="Paper",B2:B6*C2:C6))',
    ],
    solution: [{ do: "enter", cell: "G2", text: '=SUMPRODUCT((D2:D6="Paper")*B2:B6*C2:C6)' }],
};

const weighted: ChallengeStep = {
    format: "challenge",
    title: "A weighted score",
    task: "In `C7`, work out the weighted score: each score times its weight, added up and divided by the total weight.",
    sheet: {
        rows: 7,
        cols: 3,
        cells: {
            A1: "Assessment",
            B1: "Weight",
            C1: "Score",
            A2: "Quiz",
            B2: 1,
            C2: 72,
            A3: "Essay",
            B3: 2,
            C3: 85,
            A4: "Project",
            B4: 3,
            C4: 64,
            A5: "Exam",
            B5: 4,
            C5: 90,
            A7: "Weighted score",
        },
        widths: { A: 120 },
        locked: ["A1:C5", "A7"],
        headers: ["A1:C1"],
        start: "C7",
    },
    start: "C7",
    cells: ["C7"],
    hints: [
        "SUMPRODUCT gives the top half. Divide it by the sum of the weights.",
        "The weights add up to 10, but write `SUM(B2:B5)` so the formula still works when they change.",
        "`=SUMPRODUCT(B2:B5,C2:C5)/SUM(B2:B5)`",
    ],
    checks: [
        {
            kind: "value",
            cells: "C7",
            expect: { formula: "=SUMPRODUCT(B2:B5,C2:C5)/SUM(B2:B5)" },
            formula: true,
            tolerance: 0.000001,
            changes: [
                {
                    set: { B5: 2 },
                    label: "the exam's weight changed to 2",
                    tip: "Dividing by 10 only works while the weights add up to 10. Divide by `SUM(B2:B5)`.",
                },
                { set: { C3: 70 }, label: "the essay score changed to 70" },
            ],
            messages: {
                wrong: {
                    lead: "`C7` shows {value}.",
                    detail: "It should be {expected}. Divide the SUMPRODUCT by the total weight.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ["=SUMPRODUCT(B2:B5,C2:C5)/SUM(B2:B5)", "=SUM(B2:B5*C2:C5)/SUM(B2:B5)"],
    solution: [{ do: "enter", cell: "C7", text: "=SUMPRODUCT(B2:B5,C2:C5)/SUM(B2:B5)" }],
};

export default defineExercise({
    slug: "sumproduct",
    title: "SUMPRODUCT",
    description: "Multiply columns row by row and add the results.",
    level: "stretch",
    minutes: 7,
    icon: "calculator",
    access: "pro",
    format: "challenge",
    sheet: ORDER,
    steps: [total, paper, weighted],
});
