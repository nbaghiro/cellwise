import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { buildChart, monthSheet, ORDERS, REVENUE } from "./data";

const predict: PredictStep = {
    format: "predict",
    title: "Two scales, one axis",
    task: "Revenue runs from $18,000 to $37,800. Orders run from 210 to 352.",
    sheet: monthSheet([
        ["Revenue", REVENUE, true],
        ["Orders", ORDERS, false],
    ]),
    question: "You chart both as lines on one vertical axis. What happens to the Orders line?",
    options: [
        "It runs almost flat along the bottom",
        "It sits just above the revenue line",
        "Excel gives it an axis of its own",
        "Excel shows an error",
    ],
    answer: 0,
    explain:
        "One axis has to reach $37,800, so a few hundred orders barely leave zero. The ups and downs in orders disappear.",
    solution: [{ do: "press", key: "1" }],
};

const both: ChartStep = {
    format: "chart",
    mode: "build",
    title: "See the problem",
    task: "Insert a line chart of `A1:C13`, months with both measures, and look at the Orders line.",
    sheet: "keep",
    start: "A1",
    chartType: "line",
    answerType: "line",
    typeWhy: "Use a line chart for this one.",
    accept: ["A1:C13", "A2:C13"],
    done: "Orders hug the bottom of the chart. The months when orders rose and fell can't be read.",
    hints: [
        "Select the months, revenue and orders, with the header.",
        "Select `A1:C13` and insert.",
        "Select `A1:C13` and press [[insertChart]].",
    ],
    keys: [["Insert chart", "[[insertChart]]"]],
    solution: buildChart("line", "A1:C13"),
};

const combo: ChoiceStep = {
    format: "choice",
    title: "Fix it with a combo",
    kicker: "Combo chart",
    cols: 1,
    task: "The owner wants to see whether busy months for orders were also big months for revenue.",
    question: "How do you make both measures readable on one chart?",
    options: [
        {
            label: "Make two separate charts and place them side by side",
            why: "That works, but the reader has to line the months up by eye.",
        },
        {
            label: "Divide revenue by 100 in a helper column so the numbers are similar",
            why: "The lines would be close, but the axis would show the wrong amounts.",
        },
        {
            label: "Change the chart to a combo: revenue as columns, orders as a line on the secondary axis",
            why: "Each measure gets its own scale, and the different chart types show which axis belongs to which.",
        },
    ],
    answer: 2,
    explain:
        "Select the chart, choose Change Chart Type > Combo, set Orders to a line and tick Secondary Axis. Give both axes titles so nobody reads orders against dollars.",
    hints: ["Each measure needs a scale of its own."],
    solution: [{ do: "press", key: "3" }],
};

const caution: ChoiceStep = {
    format: "choice",
    title: "When not to",
    kicker: "Check your understanding",
    cols: 1,
    task: "A secondary axis can mislead. The point where two lines cross only means something when they share a scale.",
    question: "Which pair should not go on two axes?",
    options: [
        {
            label: "Revenue in dollars and number of orders",
            why: "Different units with very different sizes. A secondary axis is the usual fix.",
        },
        {
            label: "This year's revenue and last year's revenue",
            why: "Both are dollars on the same scale. Two axes would let one line look bigger than it is.",
        },
        {
            label: "Monthly rainfall in millimetres and umbrella sales",
            why: "Different units again, so each needs its own scale.",
        },
    ],
    answer: 1,
    explain:
        "Use a secondary axis only for measures in different units. When both are in the same unit, keep one axis so the reader compares them fairly.",
    hints: ["Look for the pair that's measured in the same unit."],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "combo-and-secondary-axis",
    title: "Combo and secondary axis",
    description: "Two measures with different scales on one chart.",
    level: "stretch",
    minutes: 7,
    icon: "chart-column-big",
    access: "pro",
    format: "chart",
    steps: [predict, both, combo, caution],
});
