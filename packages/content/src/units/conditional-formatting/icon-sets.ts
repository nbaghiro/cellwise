import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, column, rowsAt, rule, styleAll } from "./rules";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const SHARES = column("D", 2, 11);

/** Store, target and sales. The share of target in column D ranges from 60% to 120%. */
const STORES: readonly (readonly [string, number, number])[] = [
    ["North", 40000, 44800],
    ["Harbour", 30000, 28500],
    ["Riverside", 25000, 15000],
    ["Old Town", 45000, 54000],
    ["Westgate", 35000, 29400],
    ["Market St", 20000, 14200],
    ["Station", 38000, 39900],
    ["Parkside", 28000, 21840],
    ["Hillcrest", 32000, 31680],
    ["Bayview", 22000, 14520],
];

const TARGETS: SheetSpec = {
    rows: 12,
    cols: 4,
    cells: {
        A1: "Store",
        B1: "Target",
        C1: "Sales",
        D1: "Of target",
        ...rowsAt(
            STORES.map(([store, target, sales], i) => {
                const r = String(i + 2);
                return [store, target, sales, `=C${r}/B${r}`];
            }),
        ),
    },
    formats: {
        ...Object.fromEntries(["B", "C"].flatMap((c) => column(c, 2, 11).map((a) => [a, cur]))),
        ...Object.fromEntries(SHARES.map((a) => [a, pct])),
    },
    widths: { A: 100, B: 100, C: 100, D: 90 },
    headers: ["A1:D1"],
    start: "D2",
};

const ICONS_DONE: Message = {
    lead: "Every store has an arrow.",
    detail: "Green points up for the top third of the range, yellow sideways for the middle and red down for the bottom.",
};

const arrows: FormatStep = {
    format: "format",
    title: "Add arrows",
    task: "Add an icon set to the share of target in `D2:D11`.",
    concept:
        "An icon set puts a small symbol beside each value, sorted into bands. Arrows and traffic lights suit a column people scan for good, middling and poor.",
    sheet: TARGETS,
    start: "D2",
    compare: "D2:D11",
    target: styleAll(SHARES, pct),
    targetRules: [rule({ range: "D2:D11", type: "iconSet" })],
    checks: [
        {
            kind: "conditional",
            cells: "D2:D11",
            type: "iconSet",
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't an icon set.",
                    detail: "Select {range} and use Icon set on the Format tab.",
                },
            },
        },
    ],
    done: ICONS_DONE,
    pass: ICONS_DONE,
    solution: addRule("D2:D11", "icons"),
};

const harbour: PredictStep = {
    format: "predict",
    title: "Where the bands fall",
    task: "Harbour reached 95% of its target. Look at the lowest and highest values in column D first.",
    sheet: "keep",
    start: "D3",
    question: "Which arrow does Harbour's 95% get?",
    options: ["Green, pointing up", "Yellow, pointing sideways", "Red, pointing down"],
    answer: 1,
    explain:
        "The bands split the range from lowest to highest into thirds. Here that's 60% to 120%, so green starts at about 100% and Harbour's 95% falls in the middle third.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "icon-sets",
    title: "Icon sets",
    description: "Sort values into bands with arrows.",
    level: "core",
    minutes: 5,
    icon: "signal",
    access: "pro",
    format: "format",
    steps: [arrows, harbour],
});
