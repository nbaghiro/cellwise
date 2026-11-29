import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { buildChart, monthSheet, REVENUE } from "./data";

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Chart the year so far",
    task: "It's the start of October. Insert a line chart of revenue from January to September, `A1:B10`.",
    sheet: monthSheet([["Revenue", REVENUE, true]], { rows: 9 }),
    start: "A1",
    chartType: "line",
    answerType: "line",
    typeWhy: "Revenue over the months is a trend. Keep the chart type on Line.",
    accept: ["A1:B10", "A2:B10"],
    done: "Nine months, January to September.",
    hints: [
        "Select the months and revenue with the header.",
        "Select `A1:B10` and insert.",
        "Select `A1:B10` and press [[insertChart]].",
    ],
    keys: [
        ["Select the region", "[[selectRegion]]"],
        ["Insert chart", "[[insertChart]]"],
    ],
    solution: buildChart("line", "A1:B10"),
};

const october: PredictStep = {
    format: "predict",
    title: "A new month",
    task: "October's figures are in. You type Oct in `A11` and 30600 in `B11`, just below the data.",
    sheet: "keep",
    question: "Does the chart show October?",
    options: [
        "No. It still reads A1:B10",
        "Yes. Charts take in any row typed below their data",
        "Only after you save and reopen the workbook",
    ],
    answer: 0,
    explain:
        "A chart reads a fixed range. Rows typed below a plain range sit outside it, so every month someone has to edit the range by hand.",
    solution: [{ do: "press", key: "1" }],
};

const grow: ChoiceStep = {
    format: "choice",
    title: "Make it grow",
    kicker: "Dynamic charts",
    cols: 1,
    task: "You want the chart to take in each new month on its own.",
    question: "What's the simplest way?",
    options: [
        {
            label: "Select the whole of columns A and B before inserting the chart",
            why: "The chart then reads a million rows, most of them empty, and it's slow to work with.",
        },
        {
            label: "Format the data as a table, then chart the table",
            why: "A chart built from a table reads the table's columns. Type a new row under the table and it joins the table and the chart.",
        },
        {
            label: "Define a name with OFFSET and COUNTA and use it as the series",
            why: "That works and was the usual method before tables. It's harder to write and check, and OFFSET recalculates on every change.",
        },
    ],
    answer: 1,
    explain:
        "Format the data as a table before you insert the chart, or convert it afterwards. Charts, formulas and dropdowns that read the table all pick up new rows.",
    hints: ["Which kind of range grows when you type below it?"],
    solution: [{ do: "press", key: "2" }],
};

const filtered: ChoiceStep = {
    format: "choice",
    title: "Filtered rows",
    kicker: "Check your understanding",
    cols: 1,
    task: "The revenue is now a table with a chart. Someone filters the table to show only the months above $25,000.",
    question: "What happens to the chart?",
    options: [
        {
            label: "Nothing. It still shows every month",
            why: "By default a chart skips rows that are hidden, including rows a filter hides.",
        },
        {
            label: "It shows an error until the filter is cleared",
            why: "Filtering doesn't break a chart. It changes what's plotted.",
        },
        {
            label: "It shows only the months the filter leaves",
            why: "Hidden rows drop out of the chart, and they come back when the filter is cleared.",
        },
    ],
    answer: 2,
    explain:
        "Charts leave out hidden rows unless you change it in Select Data > Hidden and Empty Cells. That lets a filter or a slicer on a table drive the chart.",
    hints: ["Think about what a filter does to the rows it doesn't show."],
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "dynamic-charts",
    title: "Dynamic charts",
    description: "Charts that grow with the data.",
    level: "stretch",
    minutes: 6,
    icon: "chart-area",
    access: "pro",
    format: "chart",
    steps: [build, october, grow, filtered],
});
