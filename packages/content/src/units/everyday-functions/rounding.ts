import type { ExploreStep } from "@cellwise/exercises/formats/explore";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const directions: ExploreStep = {
    format: "explore",
    title: "Up, down or nearest",
    task: "Drag the value in `B2` and watch the three rounding functions.",
    concept:
        "`C2` holds `=ROUND(B2,-1)`, `D2` holds `=ROUNDUP(B2,-1)` and `E2` holds `=ROUNDDOWN(B2,-1)`. A places argument of -1 rounds to tens.",
    sheet: {
        rows: 3,
        cols: 5,
        cells: {
            B1: "Value",
            C1: "ROUND",
            D1: "ROUNDUP",
            E1: "ROUNDDOWN",
            A2: "Tens",
            B2: 25,
            C2: "=ROUND(B2,-1)",
            D2: "=ROUNDUP(B2,-1)",
            E2: "=ROUNDDOWN(B2,-1)",
        },
        widths: { C: 90, D: 100, E: 110 },
        headers: ["A1:E1"],
        locked: ["A1:E2"],
        start: "B2",
    },
    input: { cell: "B2", min: 20, max: 30, label: "Value" },
    watch: {
        cells: ["C2", "D2", "E2"],
        names: ["ROUND", "ROUNDUP", "ROUNDDOWN"],
        label: "Rounded to tens",
        max: 30,
    },
    question: "When the value is 21, which function already shows 30?",
    options: ["ROUND", "ROUNDUP", "ROUNDDOWN", "None of them"],
    answer: 1,
    explain:
        "ROUNDUP always moves away from zero, so anything over 20 becomes 30. ROUNDDOWN always cuts back to 20, and ROUND switches at 25.",
    miss: "Move the slider down to 21 and read `C2`, `D2` and `E2`.",
    hints: [
        "Move the slider towards 20 and watch which bar stays tall.",
        "At 21, ROUND shows 20. Which one shows 30?",
    ],
    solution: [
        { do: "click", testid: "fmt-explore-slider" },
        { do: "press", key: "ArrowLeft" },
        { do: "press", key: "ArrowLeft" },
        { do: "press", key: "ArrowRight" },
        { do: "click", testid: "fmt-explore-option", attr: "data-option", value: "1" },
    ],
};

const BOXES: SheetSpec = {
    rows: 6,
    cols: 3,
    cells: {
        A1: "Order",
        B1: "Cups",
        C1: "Boxes",
        A2: "Café Rosa",
        B2: 30,
        A3: "Hill School",
        B3: 48,
        A4: "Park Hotel",
        B4: 7,
        A5: "Corner Deli",
        B5: 100,
    },
    widths: { A: 110 },
    locked: ["A1:C1", "A2:B5"],
    headers: ["A1:C1"],
    start: "C2",
};

const boxes: GuidedStep = {
    format: "guided",
    title: "Whole boxes",
    task: "Cups come in boxes of 12. In `C2`, work out how many boxes the order needs, then fill it down to `C5`.",
    concept:
        "**ROUNDUP** rounds away from zero, so 2.5 boxes becomes 3. `=ROUNDUP(B2/12,0)` rounds to a whole number.",
    sheet: BOXES,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    keys: [["Fill down", "[[fillDown]]"]],
    hints: [
        "Divide the cups by 12, then round the result up.",
        "ROUNDUP takes the number and the decimal places to keep, here 0.",
        "`=ROUNDUP(B2/12,0)` in `C2`, then fill down to `C5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=ROUNDUP(B2/12,0)" },
            formula: true,
            changes: [{ set: { B3: 50 }, label: "Hill School's order changed to 50 cups" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Part of a box still needs a whole box, so round up.",
                },
            },
        },
    ],
    pass: {
        lead: "Corner Deli needs 9 boxes.",
        detail: "100 cups is 8.33 boxes. ROUND would have sent 8 and left 4 cups short.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=ROUNDUP(B2/12,0)" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const CASH: SheetSpec = {
    rows: 6,
    cols: 3,
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "Cash price",
        A2: "Sandwich",
        B2: 4.32,
        A3: "Salad",
        B3: 7.68,
        A4: "Juice",
        B4: 2.11,
        A5: "Lunch box",
        B5: 9.97,
    },
    formats: Object.fromEntries(
        ["B", "C"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), cur])),
    ),
    widths: { A: 100, C: 100 },
    locked: ["A1:C1", "A2:B5"],
    headers: ["A1:C1"],
    start: "C2",
};

const nickels: GuidedStep = {
    format: "guided",
    title: "Nearest 5 cents",
    task: "Cash prices are rounded to the nearest 5 cents. In `C2`, round the price, then fill it down to `C5`.",
    concept:
        "**MROUND** rounds to the nearest multiple: `=MROUND(B2,0.05)`. **INT** drops the decimals and always rounds down, so `INT(-3.5)` is -4.",
    sheet: CASH,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    keys: [["Fill down", "[[fillDown]]"]],
    hints: [
        "MROUND takes the number and the multiple to round to.",
        "The multiple is 5 cents, written `0.05`.",
        "`=MROUND(B2,0.05)` in `C2`, then fill down to `C5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=MROUND(B2,0.05)" },
            formula: true,
            tolerance: 0.000001,
            changes: [{ set: { B3: 7.62 }, label: "the salad's price changed to $7.62" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}, the nearest multiple of 0.05.",
                },
            },
        },
    ],
    pass: { lead: "$4.32 becomes $4.30 and $7.68 becomes $7.70." },
    solution: [
        { do: "enter", cell: "C2", text: "=MROUND(B2,0.05)" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const hidden: PredictStep = {
    format: "predict",
    title: "When rounding hides money",
    task: "Each charge holds $10.004, and the currency format shows it as $10.00.",
    sheet: {
        rows: 6,
        cols: 2,
        cells: {
            A1: "Charge",
            B1: "Amount",
            A2: "Setup",
            B2: 10.004,
            A3: "Support",
            B3: 10.004,
            A4: "Hosting",
            B4: 10.004,
            A5: "Total",
        },
        formats: Object.fromEntries([2, 3, 4, 5].map((r) => [`B${R(r)}`, cur])),
        widths: { A: 100, B: 100 },
        headers: ["A1:B1"],
        start: "B5",
    },
    question: "`B5` will hold `=SUM(B2:B4)`. What does it show?",
    options: ["$30.00", "$30.01", "$30.012", "#VALUE!"],
    answer: 1,
    reveal: [["B5", "=SUM(B2:B4)"]],
    explain:
        "A format only changes what a cell shows. Each cell still holds 10.004, so the total is 30.012, shown as $30.01. Wrap each amount in `ROUND(...,2)` when the figures shown must add up.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "rounding",
    title: "Rounding",
    description: "ROUND, ROUNDUP and when rounding hides money.",
    level: "starter",
    minutes: 7,
    icon: "target",
    access: "pro",
    format: "explore",
    steps: [directions, boxes, nickels, hidden],
});
