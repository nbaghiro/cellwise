import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";
import { buildChart, monthSheet, ORDERS, pickChart, REVENUE } from "./data";

const pick: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Choose a chart for the trend",
    task: "The shop owner asks how revenue moved through the year, month by month.",
    question: "How did monthly revenue change from January to December?",
    preview: [
        ["Month", "Revenue"],
        ["Jan", "$18,000"],
        ["Feb", "$21,600"],
        ["…", "…"],
        ["Dec", "$37,800"],
    ],
    answer: "line",
    why: {
        lead: "Line.",
        detail: "Twelve months in order read best as one line from left to right, and the dip in August stands out.",
    },
    wrong: {
        column: {
            lead: "Columns work, but twelve of them make the trend harder to follow.",
            detail: "The question is about change over time.",
        },
        pie: {
            lead: "A pie shows parts of one total.",
            detail: "Months aren't shares of anything here.",
        },
        scatter: {
            lead: "Scatter compares two measurements.",
            detail: "Months are a sequence, not a measurement.",
        },
        bar: {
            lead: "Horizontal bars suit ranked categories with long names.",
            detail: "Time reads from left to right.",
        },
    },
    hints: ["The question follows one number month by month, so the chart has to show time."],
    solution: [pickChart("line")],
};

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Build it",
    task: "Select the months and revenue, including the header, and insert a line chart.",
    sheet: monthSheet([
        ["Revenue", REVENUE, true],
        ["Orders", ORDERS, false],
    ]),
    start: "A1",
    chartType: "column",
    answerType: "line",
    typeWhy: "Revenue over twelve months is a trend. Switch the chart type to Line.",
    accept: ["A1:B13", "A2:B13"],
    done: "The header names the series and column A labels the axis from Jan to Dec.",
    hints: [
        "The chart needs the months and the revenue, plus the header. Leave Orders out.",
        "Select `A1:B13`, switch the type to Line and insert.",
        "Choose Line, select `A1:B13` and press [[insertChart]].",
    ],
    keys: [
        ["Extend the selection", "Shift+→"],
        ["Insert chart", "[[insertChart]]"],
    ],
    solution: buildChart("line", "A1:B13"),
};

const sorted: ChoiceStep = {
    format: "choice",
    title: "Keep time in order",
    kicker: "Check your understanding",
    cols: 1,
    task: "A colleague sorted the sheet by revenue, largest first, before making the same line chart.",
    question: "What does the line show now?",
    options: [
        {
            label: "The same trend as before, because Excel puts months in calendar order",
            why: "Month names here are text, and Excel plots text labels in sheet order.",
        },
        {
            label: "A line that falls steadily, with the months out of order along the axis",
            why: "Excel plots rows in the order they sit in the sheet. Sorted by revenue, the line can only go down, and it says nothing about the year.",
        },
        {
            label: "An error, because a line chart needs dates",
            why: "A line chart accepts text labels. It just draws them in the order it finds them.",
        },
    ],
    answer: 1,
    explain:
        "A line chart joins the points in the order of the rows. Sort time data by date before charting it.",
    hints: ["Think about the order Excel reads the rows in."],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "line-charts",
    title: "Line charts",
    description: "Show change over time.",
    level: "starter",
    minutes: 6,
    icon: "chart-line",
    access: "pro",
    format: "chart",
    steps: [pick, build, sorted],
});
