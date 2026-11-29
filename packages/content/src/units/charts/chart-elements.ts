import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";
import { buildChart, monthSheet, REVENUE } from "./data";

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Start with the chart",
    task: "Insert a line chart of the months and revenue, header included. The next steps tidy it.",
    sheet: monthSheet([["Revenue", REVENUE, true]]),
    start: "A1",
    chartType: "line",
    answerType: "line",
    typeWhy: "Revenue over the year is a trend. Keep the chart type on Line.",
    accept: ["A1:B13", "A2:B13"],
    done: "Excel adds a title, a legend and two axes by default. Each one is a chart element you can change.",
    hints: [
        "Select the months and revenue with the header.",
        "Select `A1:B13` and insert.",
        "Select `A1:B13` and press [[insertChart]].",
    ],
    keys: [
        ["Select the region", "[[selectRegion]]"],
        ["Insert chart", "[[insertChart]]"],
    ],
    solution: buildChart("line", "A1:B13"),
};

const title: ChoiceStep = {
    format: "choice",
    title: "Write the title",
    kicker: "Chart title",
    cols: 1,
    task: "Excel titled the chart Revenue, from the header. The chart goes into a report for the owner.",
    question: "Which title helps the reader most?",
    options: [
        {
            label: "Revenue",
            why: "It names the series but leaves the reader to work out the point.",
        },
        {
            label: "Chart 1",
            why: "That's a placeholder. It says nothing about the data.",
        },
        {
            label: "Revenue doubled over the year, with a dip in August",
            why: "It tells the reader what to see, and the chart backs it up: $18,000 in January, $37,800 in December.",
        },
        {
            label: "Monthly revenue figures for the year as recorded in the sales sheet",
            why: "Long, and it still doesn't say what happened.",
        },
    ],
    answer: 2,
    explain:
        "A title that states the finding makes the chart say one thing. Click the title on the chart to type over it.",
    hints: ["Which title would still be useful if the reader only glanced at it?"],
    solution: [{ do: "press", key: "3" }],
};

const legend: ChoiceStep = {
    format: "choice",
    title: "The legend",
    kicker: "Legend",
    cols: 1,
    task: "The chart has one line, and the legend underneath says Revenue.",
    question: "What should you do with the legend?",
    options: [
        {
            label: "Keep it, because every chart needs a legend",
            why: "A legend tells series apart. With only one series there's nothing to tell apart.",
        },
        {
            label: "Remove it, because the title already says the line is revenue",
            why: "With one series, the legend repeats the title and takes space from the plot.",
        },
        {
            label: "Move it above the chart so it's seen first",
            why: "Moving it doesn't add anything. It still repeats the title.",
        },
    ],
    answer: 1,
    explain:
        "Keep a legend when there are two or more series. Use the + button beside a chart, or Chart Design > Add Chart Element, to turn elements on and off.",
    hints: ["How many series does the chart have?"],
    solution: [{ do: "press", key: "2" }],
};

const axis: ChoiceStep = {
    format: "choice",
    title: "The vertical axis",
    kicker: "Axes",
    cols: 1,
    task: "Someone set the vertical axis of a column chart to start at $17,000 instead of $0.",
    question: "What does that do to the chart?",
    options: [
        {
            label: "It makes the differences between months look much bigger than they are",
            why: "A column's height should match its value. Cut the axis and a 10% difference can look like a doubling.",
        },
        {
            label: "Nothing important, because the numbers on the axis are still right",
            why: "Readers compare the heights of columns before they read the axis.",
        },
        {
            label: "It hides the months below $17,000",
            why: "Excel still draws them, just very short. The real problem is that every height is now misleading.",
        },
    ],
    answer: 0,
    explain:
        "Start column and bar axes at zero. A line chart can start higher, because it shows change rather than size.",
    hints: ["What does the reader compare first on a column chart?"],
    solution: [{ do: "press", key: "1" }],
};

const labels: ChoiceStep = {
    format: "choice",
    title: "Data labels",
    kicker: "Data labels",
    cols: 1,
    task: "The owner wants to quote December's exact revenue from the chart.",
    question: "How should you add the number?",
    options: [
        {
            label: "Add data labels to all twelve points",
            why: "Twelve numbers crowd the line, and the one the owner wants gets lost.",
        },
        {
            label: "Add gridlines every $1,000 so it can be read off the axis",
            why: "Dense gridlines clutter the chart, and the reader still has to estimate.",
        },
        {
            label: "Add a data label to the December point only",
            why: "The reader gets the exact figure where it matters, and the line stays clean.",
        },
    ],
    answer: 2,
    explain:
        "Click the line once to select the series, click again to select one point, then add a data label to just that point.",
    hints: ["The owner needs one number, not twelve."],
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "chart-elements",
    title: "Chart elements",
    description: "Titles, labels, legend and axes that help the reader.",
    level: "core",
    minutes: 7,
    icon: "type",
    access: "pro",
    format: "chart",
    steps: [build, title, legend, axis, labels],
});
