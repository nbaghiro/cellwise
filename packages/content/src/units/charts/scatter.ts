import type { SheetSpec } from "@cellwise/exercises";
import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { pickChart } from "./data";

const R = (row: number) => String(row);

const DAYS: readonly (readonly [number, number])[] = [
    [14, 86],
    [21, 158],
    [17, 121],
    [25, 204],
    [12, 74],
    [19, 133],
    [28, 231],
    [23, 167],
    [16, 112],
    [26, 219],
    [11, 69],
    [22, 181],
];

const cells: Record<string, string | number> = { A1: "Temperature (°C)", B1: "Drinks sold" };
DAYS.forEach(([temp, sold], i) => {
    cells[`A${R(i + 2)}`] = temp;
    cells[`B${R(i + 2)}`] = sold;
});

const KIOSK: SheetSpec = {
    rows: 15,
    cols: 4,
    widths: { A: 132, B: 104 },
    cells,
    headers: ["A1:B1"],
    locked: ["A1:B13"],
    start: "A1",
};

const pick: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Choose a chart for two numbers",
    task: "A beach kiosk logged the temperature and the cold drinks sold on twelve days.",
    question: "Do warmer days sell more cold drinks?",
    preview: [
        ["Temperature (°C)", "Drinks sold"],
        ["14", "86"],
        ["21", "158"],
        ["…", "…"],
        ["22", "181"],
    ],
    answer: "scatter",
    why: {
        lead: "Scatter.",
        detail: "Each day becomes a point placed by its temperature and its sales. A pattern in the points answers the question.",
    },
    wrong: {
        column: {
            lead: "Columns would need a category for each day.",
            detail: "Temperature is a measurement, so it belongs on an axis with a scale.",
        },
        line: {
            lead: "A line joins the days in the order they're listed.",
            detail: "The days aren't in temperature order, so the line would zigzag.",
        },
        pie: {
            lead: "A pie shows parts of one total.",
            detail: "The question is about how two measurements relate.",
        },
        bar: {
            lead: "Bars rank categories.",
            detail: "Here every day has two numbers to compare.",
        },
    },
    hints: ["Each day has two numbers, and the question asks how they relate."],
    solution: [pickChart("scatter")],
};

const axes: PredictStep = {
    format: "predict",
    title: "Which way round",
    task: "You select `A1:B13` and insert a scatter chart.",
    sheet: KIOSK,
    question: "Which column goes along the horizontal axis?",
    options: [
        "Temperature, the left column",
        "Drinks sold, the right column",
        "Whichever column has bigger numbers",
        "Neither. Excel numbers the days 1 to 12",
    ],
    answer: 0,
    explain:
        "Excel puts the left column of the selection on the horizontal axis and the next column up the side. Put the measure you think drives the other on the left.",
    solution: [{ do: "press", key: "1" }],
};

const reading: ChoiceStep = {
    format: "choice",
    title: "Read the pattern",
    kicker: "Check your understanding",
    cols: 1,
    task: "On the scatter chart, the points rise from bottom left to top right in a fairly tight band.",
    question: "What can you say from the chart?",
    options: [
        {
            label: "Each extra degree sells exactly eight more drinks",
            why: "The chart shows a pattern, not an exact rate. A trendline would estimate the rate.",
        },
        {
            label: "Warmer days tended to sell more drinks",
            why: "That's what a rising band of points shows, and no more.",
        },
        {
            label: "Temperature is the only thing that affects sales",
            why: "The chart shows two measures. Other things, such as weekends or events, aren't in it.",
        },
    ],
    answer: 1,
    explain:
        "A scatter chart shows whether two measures move together. To estimate by how much, add a trendline from the + button beside the chart.",
    hints: ["Say only what the points show."],
    solution: [{ do: "press", key: "2" }],
};

const uneven: ChoiceStep = {
    format: "choice",
    title: "Uneven gaps",
    kicker: "Line or scatter",
    cols: 1,
    task: "You measured a seedling's height on days 1, 2, 5, 14 and 30.",
    question: "Which chart puts the days at the right distances apart?",
    options: [
        {
            label: "A line chart, because the data is over time",
            why: "A line chart treats the days as labels and spaces them evenly, so day 14 to day 30 looks as short as day 1 to day 2.",
        },
        {
            label: "A column chart, one column per day",
            why: "Columns are evenly spaced too, so the gaps between days disappear.",
        },
        {
            label: "A scatter chart with lines, days across and height up",
            why: "Scatter places each day by its value, so the long gap before day 30 shows as a long gap.",
        },
    ],
    answer: 2,
    explain:
        "When the steps along the horizontal axis are uneven numbers, use a scatter chart. Scatter with Straight Lines joins the points if you still want a line.",
    hints: ["Which chart treats the days as numbers rather than labels?"],
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "scatter",
    title: "Scatter",
    description: "Show how two measurements relate.",
    level: "stretch",
    minutes: 6,
    icon: "chart-scatter",
    access: "pro",
    format: "chart",
    steps: [pick, axes, reading, uneven],
});
