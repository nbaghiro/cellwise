import type { ExploreStep } from "@cellwise/exercises/formats/explore";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const shipping: ExploreStep = {
    format: "explore",
    title: "Watch a comparison flip",
    task: "Orders under $50.00 pay $5.00 shipping. Drag the order total and watch `C2` and `D2`.",
    concept:
        "`C2` holds `=B2<50`, which shows TRUE or FALSE. `D2` holds `=5*(B2<50)`: in a calculation TRUE counts as 1 and FALSE as 0.",
    sheet: {
        rows: 3,
        cols: 4,
        cells: {
            A1: "Order",
            B1: "Total",
            C1: "Under $50?",
            D1: "Shipping",
            A2: "Online order",
            B2: 50,
            C2: "=B2<50",
            D2: "=5*(B2<50)",
        },
        formats: { B2: cur, D2: cur },
        widths: { A: 110, C: 100 },
        headers: ["A1:D1"],
        locked: ["A1:D2"],
        start: "B2",
    },
    input: { cell: "B2", min: 40, max: 60, label: "Order total", format: cur },
    watch: {
        cells: ["B2", "D2"],
        names: ["Total", "Shipping"],
        label: "Order total and shipping",
        format: cur,
        max: 60,
    },
    question: "Why does shipping drop to $0.00 when the total reaches $50.00?",
    options: [
        "Excel rounds the total down",
        "B2<50 turns FALSE, and FALSE counts as 0",
        "The formula stops working at 50",
        "TRUE counts as 0 in a calculation",
    ],
    answer: 1,
    explain:
        "At $49.00, `B2<50` is TRUE, so shipping is 5 times 1. At $50.00 it's FALSE, so shipping is 5 times 0.",
    miss: "Move the slider one step either side of $50.00 and watch `C2` and `D2` together.",
    hints: [
        "Watch `C2` as the total crosses $50.00.",
        "`C2` changes from TRUE to FALSE at the same moment shipping drops. What's 5 times FALSE?",
    ],
    solution: [
        { do: "click", testid: "fmt-explore-slider" },
        { do: "press", key: "ArrowLeft" },
        { do: "press", key: "ArrowRight" },
        { do: "press", key: "ArrowRight" },
        { do: "click", testid: "fmt-explore-option", attr: "data-option", value: "1" },
    ],
};

const targets: GuidedStep = {
    format: "guided",
    title: "Did each rep hit target?",
    task: "In `D2`, test whether the rep's sales are at least their target. Then fill it down to `D6`.",
    concept:
        "Comparisons use `=`, `<>`, `<`, `>`, `<=` and `>=`, and return TRUE or FALSE. `=B2>=C2` asks whether `B2` is at least `C2`.",
    sheet: {
        rows: 8,
        cols: 4,
        cells: {
            A1: "Rep",
            B1: "Sales",
            C1: "Target",
            D1: "Hit target?",
            A2: "Ana",
            B2: 12400,
            C2: 12000,
            A3: "Ben",
            B3: 9800,
            C3: 11000,
            A4: "Chloe",
            B4: 15000,
            C4: 15000,
            A5: "Dev",
            B5: 7200,
            C5: 8000,
            A6: "Elif",
            B6: 13900,
            C6: 12500,
            A8: "Reps on target",
        },
        formats: Object.fromEntries(
            ["B", "C"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [`${c}${String(r)}`, cur])),
        ),
        widths: { A: 120, D: 100 },
        locked: ["A1:D1", "A2:C6", "A8"],
        headers: ["A1:D1"],
        start: "D2",
    },
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6"],
    keys: [["Fill down", "[[fillDown]]"]],
    hints: [
        "Compare `B2` with `C2` using `>=`.",
        "Type `=B2>=C2` in `D2`, then fill down.",
        "`=B2>=C2` in `D2`, then select `D2:D6` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D6",
            expect: { formula: "=B2>=C2" },
            formula: true,
            changes: [{ set: { B3: 11500 }, label: "Ben's sales changed to $11,500.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Chloe is exactly on target, which counts, so use `>=`.",
                },
            },
        },
    ],
    pass: {
        lead: "Three TRUE, two FALSE.",
        detail: "Chloe's 15,000 against 15,000 is TRUE because `>=` includes equal.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=B2>=C2" },
        { do: "select", range: "D2:D6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const count: GuidedStep = {
    format: "guided",
    title: "Count the TRUEs",
    task: "In `B8`, count how many reps hit target.",
    concept:
        "`COUNTIF(D2:D6,TRUE)` counts the TRUE cells. Because TRUE counts as 1 in arithmetic, `=SUM(--D2:D6)` gives the same answer.",
    sheet: "keep",
    start: "B8",
    cells: ["B8"],
    hints: [
        "COUNTIF counts the cells in a range that match a value.",
        "The range is `D2:D6` and the value to match is TRUE.",
        "`=COUNTIF(D2:D6,TRUE)` in `B8`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B8",
            expect: { formula: "=COUNTIF(D2:D6,TRUE)" },
            formula: true,
            changes: [{ set: { B5: 9000 }, label: "Dev's sales changed to $9,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Count the TRUE cells in `D2:D6`. The answer is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Three reps on target.", detail: "Change a rep's sales and the count follows." },
    solution: [{ do: "enter", cell: "B8", text: "=COUNTIF(D2:D6,TRUE)" }],
};

const textCompare: PredictStep = {
    format: "predict",
    title: "Comparing text",
    task: "Comparisons work on text too. Read the formula before it runs.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "First", B1: "Second", C1: "Same?", A2: "Apple", B2: "APPLE" },
        widths: { C: 90 },
        headers: ["A1:C1"],
        start: "C2",
    },
    question: "`C2` will hold `=A2=B2`. What does it show?",
    options: ["TRUE", "FALSE", "#VALUE!", "0"],
    answer: 0,
    reveal: [["C2", "=A2=B2"]],
    explain:
        "Comparing text with `=` ignores upper and lower case, so Apple and APPLE count as the same. EXACT compares them case by case when that matters.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "comparing-values",
    title: "Comparing values",
    description: "TRUE and FALSE, and how they count.",
    level: "starter",
    minutes: 6,
    icon: "scale",
    access: "pro",
    format: "explore",
    steps: [shipping, targets, count, textCompare],
});
