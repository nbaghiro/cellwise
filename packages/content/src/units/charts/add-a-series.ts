import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";
import { buildChart, COSTS, monthSheet, REVENUE } from "./data";

const first: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Revenue first",
    task: "Insert a line chart of the months and revenue, header included.",
    sheet: monthSheet([
        ["Revenue", REVENUE, true],
        ["Costs", COSTS, true],
    ]),
    start: "A1",
    chartType: "line",
    answerType: "line",
    typeWhy: "Keep the chart type on Line.",
    accept: ["A1:B13", "A2:B13"],
    done: "One line, named Revenue by its header.",
    hints: [
        "Select the months and revenue with the header. Leave Costs out for now.",
        "Select `A1:B13` and insert.",
        "Select `A1:B13` and press [[insertChart]].",
    ],
    keys: [["Insert chart", "[[insertChart]]"]],
    solution: buildChart("line", "A1:B13"),
};

const second: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Add the costs",
    task: "Add Costs as a second series: make the chart read `A1:C13`.",
    concept:
        "A chart's data is a range like any other. In Excel, select the chart and drag the outline around its data in the sheet to take in column C, or use Select Data and Add.",
    sheet: "keep",
    start: "A1",
    chartType: "line",
    answerType: "line",
    typeWhy: "Keep the chart type on Line.",
    accept: ["A1:C13", "A2:C13"],
    done: "Two lines share the axis, each named by its header. The gap between them is the profit.",
    hints: [
        "The new range is the old one plus column C.",
        "Select `A1:C13` and insert.",
        "Select `A1:C13` and press [[insertChart]].",
    ],
    keys: [["Insert chart", "[[insertChart]]"]],
    solution: buildChart("line", "A1:C13"),
};

const apart: ChoiceStep = {
    format: "choice",
    title: "A series somewhere else",
    kicker: "Check your understanding",
    cols: 1,
    task: "Last year's revenue is in column F, away from the chart's data.",
    question: "How do you add it to the chart?",
    options: [
        {
            label: "Copy column F next to column C first",
            why: "That works, but it changes the sheet just to suit the chart. The chart can read a column anywhere.",
        },
        {
            label: "Select the chart, then Select Data, Add, with F1 as the name and F2:F13 as the values",
            why: "The new series reads its own range, so the data can stay where it is.",
        },
        {
            label: "Select A1:C13 and F1:F13 together and insert a new chart",
            why: "That makes a second chart rather than adding to the first.",
        },
    ],
    answer: 1,
    explain:
        "Select Data lists every series with the range it reads. Add a series there, or edit one to point at different cells.",
    hints: ["The series is in another column, but the chart can read any range."],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "add-a-series",
    title: "Add a series",
    description: "Put a second measure on the same chart.",
    level: "core",
    minutes: 6,
    icon: "list-plus",
    access: "pro",
    format: "chart",
    steps: [first, second, apart],
});
