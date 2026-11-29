import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, column, rowsAt, rule, styleAll } from "./rules";

const cur = { number: "currency" } as const;
const SALES_CELLS = column("C", 2, 13);

const REPS: readonly (readonly [string, string, number, number])[] = [
    ["Ana", "North", 48200, 310],
    ["Ben", "South", 31750, 280],
    ["Chen", "East", 56900, 342],
    ["Dee", "West", 27400, 198],
    ["Eli", "North", 39100, 265],
    ["Fay", "South", 61300, 355],
    ["Gus", "East", 22800, 176],
    ["Hana", "West", 44650, 301],
    ["Ivo", "North", 35200, 240],
    ["Jia", "South", 52400, 330],
    ["Kai", "East", 29900, 215],
    ["Lea", "West", 41800, 288],
];

const QUARTER: SheetSpec = {
    rows: 14,
    cols: 4,
    cells: {
        A1: "Rep",
        B1: "Region",
        C1: "Sales",
        D1: "Calls",
        ...rowsAt(REPS),
    },
    formats: Object.fromEntries(SALES_CELLS.map((a) => [a, cur])),
    widths: { C: 110 },
    headers: ["A1:D1"],
    start: "C2",
};

const TOP_DONE: Message = {
    lead: "Fay, Chen and Jia are the top three.",
    detail: "If another rep overtakes Jia, the highlight moves to them.",
};

const topThree: FormatStep = {
    format: "format",
    title: "Highlight the top three",
    task: "Highlight the **3** highest sales in `C2:C13`.",
    concept:
        "Top 10 is where the rule starts, and you can change the number. A Top 3 rule picks the three highest values wherever they sit in the range.",
    sheet: QUARTER,
    start: "C2",
    compare: "C2:C13",
    target: styleAll(SALES_CELLS, cur),
    targetRules: [rule({ range: "C2:C13", type: "top", count: 3 })],
    checks: [
        {
            kind: "conditional",
            cells: "C2:C13",
            type: "top",
            count: 3,
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "It should be Top items, with 3 in the rule box.",
                },
            },
        },
    ],
    done: TOP_DONE,
    pass: TOP_DONE,
    solution: addRule("C2:C13", "top", "3"),
};

const topPercent: PredictStep = {
    format: "predict",
    title: "Top 10 percent",
    task: "Top rules can also pick a share of the cells instead of a count.",
    sheet: "keep",
    start: "C2",
    question: "A Top 10% rule on `C2:C13` would colour how many cells?",
    options: ["1", "2", "3", "10"],
    answer: 0,
    explain:
        "The percentage counts cells. 10% of 12 cells is 1.2, which Excel rounds down to 1, so only Fay's $61,300.00 would light up.",
    solution: [{ do: "press", key: "1" }],
};

const BELOW_DONE: Message = {
    lead: "Five reps made fewer calls than average.",
    detail: "The average is 275. Eli's 265 is close, and still below it.",
};

const belowAverage: FormatStep = {
    format: "format",
    title: "Below average calls",
    task: "Highlight the reps in `D2:D13` who made fewer calls than the average.",
    concept:
        "Below average works out the average of the range for you. When a number changes, the average and the highlight both update.",
    sheet: "keep",
    start: "D2",
    compare: "D2:D13",
    target: {},
    targetRules: [rule({ range: "D2:D13", type: "belowAverage" })],
    checks: [
        {
            kind: "conditional",
            cells: "D2:D13",
            type: "belowAverage",
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "It should be Below average.",
                },
            },
        },
    ],
    done: BELOW_DONE,
    pass: BELOW_DONE,
    solution: addRule("D2:D13", "below"),
};

export default defineExercise({
    slug: "top-and-bottom-rules",
    title: "Top and bottom rules",
    description: "Pick out the highest, the lowest and the below average.",
    level: "starter",
    minutes: 5,
    icon: "trophy",
    access: "pro",
    format: "format",
    steps: [topThree, topPercent, belowAverage],
});
