import type { ConceptStep } from "@cellwise/exercises/formats/concept";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;

/** A column of formulas written as text, with the result beside each one once it runs. */
const WORKINGS = {
    rows: 4,
    cols: 2,
    cells: { A1: "Formula", B1: "Result", A2: "'=2+3*4", A3: "'=(2+3)*4", A4: "'=-2^2" },
    widths: { A: 130, B: 100 },
    headers: ["A1:B1"],
    start: "B2",
};

const precedence: PredictStep = {
    format: "predict",
    title: "Which part goes first?",
    task: "Read the formula in `A2` before it runs in `B2`.",
    sheet: WORKINGS,
    question: "What does `=2+3*4` return?",
    options: ["20", "14", "24", "9"],
    answer: 1,
    reveal: [["B2", "=2+3*4"]],
    explain:
        "Excel multiplies before it adds, so `3*4` is worked out first. 2 plus 12 is 14, not the 20 you'd get reading left to right.",
    solution: [{ do: "press", key: "2" }],
};

const rules: ConceptStep = {
    format: "concept",
    illus: "precedence",
    title: "The order Excel follows",
    idea: "Brackets go first. Then powers (`^`), then multiplication and division, then addition and subtraction. Operators on the same level run left to right.",
    task: "Switch between the two formulas and compare the results.",
};

const brackets: PredictStep = {
    format: "predict",
    title: "Brackets change it",
    task: "Same numbers, with brackets round the addition. Read the formula in `A3`.",
    sheet: WORKINGS,
    start: "B3",
    question: "What does `=(2+3)*4` return? Type the number.",
    answer: 20,
    reveal: [
        ["B2", "=2+3*4"],
        ["B3", "=(2+3)*4"],
    ],
    explain: "The brackets make Excel add first: 2 plus 3 is 5, and 5 times 4 is 20.",
    solution: [{ do: "type", text: "20" }],
};

const discount: PredictStep = {
    format: "predict",
    title: "Pick the sale price",
    task: "A $40.00 jacket is 25% off. The price is in `B2` and the discount in `C2`.",
    sheet: {
        rows: 3,
        cols: 4,
        cells: {
            A1: "Item",
            B1: "Price",
            C1: "Discount",
            D1: "Sale price",
            A2: "Jacket",
            B2: 40,
            C2: 0.25,
        },
        formats: { B2: cur, C2: pct, D2: cur },
        widths: { D: 110 },
        headers: ["A1:D1"],
        start: "D2",
    },
    question: "Which formula gives the sale price in `D2`?",
    options: ["=B2*1-C2", "=B2*(1-C2)", "=B2-1*C2", "=(B2*1)-C2"],
    answer: 1,
    reveal: [["D2", "=B2*(1-C2)"]],
    explain:
        "`1-C2` is the share you still pay, 75%. Without the brackets Excel multiplies first and takes 0.25 off the whole price, which gives $39.75.",
    solution: [{ do: "press", key: "2" }],
};

const average: GuidedStep = {
    format: "guided",
    title: "Average two scores",
    task: "In `D2`, work out the average of the two test scores. Then fill it down to `D4`.",
    concept:
        "Add the two scores, then divide by 2. Brackets make the addition happen before the division.",
    sheet: {
        rows: 5,
        cols: 4,
        cells: {
            A1: "Student",
            B1: "Test 1",
            C1: "Test 2",
            D1: "Average",
            A2: "Amara",
            B2: 72,
            C2: 88,
            A3: "Jonas",
            B3: 64,
            C3: 70,
            A4: "Priya",
            B4: 91,
            C4: 85,
        },
        widths: { A: 100 },
        locked: ["A1:D1", "A2:C4"],
        headers: ["A1:D1"],
        start: "D2",
    },
    start: "D2",
    cells: ["D2", "D3", "D4"],
    keys: [["Fill down", "[[fillDown]]"]],
    hints: [
        "Add `B2` and `C2` inside brackets, then divide by 2.",
        "Type `=(B2+C2)/2` in `D2`, then select `D2:D4` and fill down.",
        "`=(B2+C2)/2` in `D2`, then select `D2:D4` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D4",
            expect: { formula: "=(B2+C2)/2" },
            formula: true,
            changes: [{ set: { B2: 50 }, label: "Amara's first score changed to 50" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Without brackets Excel halves the second score first. Put brackets round the addition.",
                },
            },
        },
    ],
    pass: {
        lead: "Right: 80, 67 and 88.",
        detail: "`=AVERAGE(B2:C2)` would work too. It adds and divides in one function.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=(B2+C2)/2" },
        { do: "select", range: "D2:D4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const minus: PredictStep = {
    format: "predict",
    title: "One that catches people out",
    task: "Read the formula in `A4` before it runs in `B4`.",
    sheet: WORKINGS,
    start: "B4",
    question: "What does `=-2^2` return? Type the number.",
    answer: 4,
    reveal: [["B4", "=-2^2"]],
    explain:
        "Excel applies the minus sign before the power, so it reads `(-2)^2`, which is 4. In maths -2² usually means -4, so write `=-(2^2)` when that's what you want.",
    solution: [{ do: "type", text: "4" }],
};

export default defineExercise({
    slug: "order-of-operations",
    title: "Order of operations",
    description: "Why =2+3*4 is 14, and where brackets change it.",
    level: "starter",
    minutes: 5,
    icon: "parentheses",
    access: "free",
    format: "predict",
    steps: [precedence, rules, brackets, discount, average, minus],
});
