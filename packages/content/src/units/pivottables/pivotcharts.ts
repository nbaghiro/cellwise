import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";
import { MONTHS, SALES, STORES, totals } from "./sales";

const short = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const byStore = totals(SALES, "Store", "Revenue");
const byMonth = totals(SALES, "Month", "Revenue");

const stores: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Compare the stores",
    task: "You select a cell in the PivotTable of revenue by store and choose PivotChart. Your manager wants to see which store leads.",
    concept:
        "A PivotChart draws whatever its PivotTable shows. Change the fields or filters on one and the other follows.",
    question: "Which chart compares four stores best?",
    preview: [["Store", "Sum of Revenue"], ...STORES.map((s) => [s, short(byStore.get(s) ?? 0)])],
    answer: "column",
    why: {
        lead: "Column.",
        detail: "Four bars side by side make the leader and the gaps easy to read.",
    },
    wrong: {
        line: {
            lead: "A line joins the stores as if they were steps in time.",
            detail: "Stores have no order, so the slope between them means nothing.",
        },
        pie: {
            lead: "A pie shows shares, and four similar slices are hard to rank.",
            detail: "The question is which is biggest, which bars answer at a glance.",
        },
        scatter: {
            lead: "Scatter needs two numbers for each point.",
            detail: "Here each store has one number.",
        },
        bar: {
            lead: "Bars work too, but they suit long names or many items.",
            detail: "Four short store names fit fine under columns.",
        },
    },
    hints: ["You're comparing a few categories."],
    solution: [{ do: "click", testid: "fmt-chart-pick", attr: "data-value", value: "column" }],
};

const months: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Over six months",
    task: "Now the PivotTable has Month in Rows instead of Store, and the chart follows.",
    question: "How did revenue move from January to June? Which chart shows that best?",
    preview: [["Month", "Sum of Revenue"], ...MONTHS.map((m) => [m, short(byMonth.get(m) ?? 0)])],
    answer: "line",
    why: {
        lead: "Line.",
        detail: "Months are in order, so a line shows the rise to April and the dip in May.",
    },
    wrong: {
        column: {
            lead: "Columns work, but a line follows the trend more easily.",
            detail: "The question is about change over time.",
        },
        pie: {
            lead: "A pie shows parts of one total.",
            detail: "The question asks how revenue moved, not each month's share.",
        },
        scatter: {
            lead: "Scatter compares two measurements.",
            detail: "Months are a sequence, not a measurement.",
        },
        bar: {
            lead: "Horizontal bars put time top to bottom.",
            detail: "Time reads best left to right.",
        },
    },
    hints: ["The question says from January to June. That's time."],
    solution: [{ do: "click", testid: "fmt-chart-pick", attr: "data-value", value: "line" }],
};

const linked: ChoiceStep = {
    format: "choice",
    title: "Filter the chart",
    cols: 1,
    task: "You use the Quarter button on the PivotChart to show Q2 only.",
    question: "What happens to the PivotTable it came from?",
    options: [
        {
            label: "Nothing, the chart has its own filter",
            why: "A PivotChart has no layout of its own. Its buttons change the PivotTable.",
        },
        {
            label: "It filters to Q2 as well",
            why: "Chart and table share one layout, so filtering either filters both.",
        },
        {
            label: "Excel asks whether to filter it too",
            why: "There's no question to answer. They always move together.",
        },
    ],
    answer: 1,
    explain:
        "If you need the chart and the table to show different things, make a second PivotTable for the chart.",
    hints: ["A PivotChart draws its PivotTable."],
    solution: [{ do: "press", key: "2" }],
};

const series: ChoiceStep = {
    format: "choice",
    title: "Add a field",
    cols: 1,
    task: "The PivotChart of revenue by store is a column chart. You drag Product into Columns on the PivotTable.",
    question: "What does the chart show now?",
    options: [
        {
            label: "Four columns for each store, one per product, with a legend",
            why: "Each product in Columns becomes a series, so every store gets a cluster.",
        },
        {
            label: "The same four columns, because charts ignore Columns",
            why: "Columns on the PivotTable become the chart's series.",
        },
        {
            label: "One column per product instead of per store",
            why: "Store is still in Rows, so stores stay along the axis.",
        },
    ],
    answer: 0,
    explain:
        "Rows become the axis and Columns become the series. Swap the two fields to cluster by product instead.",
    hints: ["Rows go along the axis. What does Columns turn into?"],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "pivotcharts",
    title: "PivotCharts",
    description: "A chart that moves with its pivot.",
    level: "stretch",
    minutes: 6,
    icon: "chart-column",
    access: "pro",
    format: "chart",
    steps: [stores, months, linked, series],
});
