import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, column, rowsAt, rule, styleAll } from "./rules";

const pct = { number: "percent" } as const;
const RATES = column("C", 2, 13);

const MONTHS: readonly (readonly [string, number, number])[] = [
    ["Jan", 12400, 0.021],
    ["Feb", 11800, 0.024],
    ["Mar", 15200, 0.019],
    ["Apr", 16900, 0.027],
    ["May", 18300, 0.031],
    ["Jun", 21700, 0.029],
    ["Jul", 19800, 0.022],
    ["Aug", 17400, 0.018],
    ["Sep", 22600, 0.033],
    ["Oct", 24100, 0.035],
    ["Nov", 28900, 0.041],
    ["Dec", 26300, 0.038],
];

const SITE: SheetSpec = {
    rows: 14,
    cols: 3,
    cells: {
        A1: "Month",
        B1: "Visits",
        C1: "Conversion",
        ...rowsAt(MONTHS),
    },
    formats: Object.fromEntries(RATES.map((a) => [a, pct])),
    widths: { B: 110, C: 110 },
    headers: ["A1:C1"],
    start: "B2",
};

const BARS_DONE: Message = {
    lead: "Every month has a bar.",
    detail: "November's is the longest, and the bars grow through the year.",
};

const bars: FormatStep = {
    format: "format",
    title: "Add data bars",
    task: "Add data bars to the visits in `B2:B13`.",
    concept:
        "A data bar fills part of each cell in proportion to its value, so a column of numbers reads like a small bar chart.",
    sheet: SITE,
    start: "B2",
    compare: "B2:B13",
    target: {},
    targetRules: [rule({ range: "B2:B13", type: "dataBar" })],
    checks: [
        {
            kind: "conditional",
            cells: "B2:B13",
            type: "dataBar",
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't data bars.",
                    detail: "Select {range} and use Data bars on the Format tab.",
                },
            },
        },
    ],
    done: BARS_DONE,
    pass: BARS_DONE,
    solution: addRule("B2:B13", "bars"),
};

const longest: PredictStep = {
    format: "predict",
    title: "What sets the length",
    task: "Each bar's length depends on the other values in the range.",
    sheet: "keep",
    start: "B12",
    question: "If November's visits doubled to 57,800, what would happen to the other bars?",
    options: ["They'd get shorter", "They'd stay the same", "They'd get longer"],
    answer: 0,
    explain:
        "Bars are drawn against the range's lowest and highest values. A bigger maximum makes every other month a smaller share of it, so their bars shrink.",
    solution: [{ do: "press", key: "1" }],
};

const SCALE_DONE: Message = {
    lead: "The conversion rates are shaded from lowest to highest.",
    detail: "August is the weakest month and November the strongest.",
};

const scale: FormatStep = {
    format: "format",
    title: "Shade with a colour scale",
    task: "Add a colour scale to the conversion rates in `C2:C13`.",
    concept:
        "A colour scale shades each cell between two or three colours, from the lowest value to the highest. It suits rates and scores where the middle matters as much as the ends.",
    sheet: "keep",
    start: "C2",
    compare: "C2:C13",
    target: styleAll(RATES, pct),
    targetRules: [rule({ range: "C2:C13", type: "colorScale" })],
    checks: [
        {
            kind: "conditional",
            cells: "C2:C13",
            type: "colorScale",
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't a colour scale.",
                    detail: "Select {range} and use Colour scale on the Format tab.",
                },
            },
        },
    ],
    done: SCALE_DONE,
    pass: SCALE_DONE,
    solution: addRule("C2:C13", "scale"),
};

export default defineExercise({
    slug: "colour-scales-and-data-bars",
    title: "Colour scales and data bars",
    description: "See the pattern in a column of numbers.",
    level: "starter",
    minutes: 5,
    icon: "chart-bar",
    access: "pro",
    format: "format",
    steps: [bars, longest, scale],
});
