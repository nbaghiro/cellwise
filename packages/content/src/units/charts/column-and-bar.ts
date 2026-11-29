import type { SheetSpec } from "@cellwise/exercises";
import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";
import { buildChart, pickChart } from "./data";

const cur = { number: "currency" } as const;

const REGIONS: SheetSpec = {
    rows: 8,
    cols: 4,
    widths: { A: 96, B: 112 },
    cells: {
        A1: "Region",
        B1: "Sales",
        A2: "North",
        B2: 48200,
        A3: "South",
        B3: 61900,
        A4: "East",
        B4: 39400,
        A5: "West",
        B5: 55100,
    },
    formats: { B2: cur, B3: cur, B4: cur, B5: cur },
    headers: ["A1:B1"],
    locked: ["A1:B5"],
    start: "A1",
};

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Build a column chart",
    task: "Select the regions and their sales, including the header row, and insert a column chart.",
    concept:
        "Excel reads the selection the same way every time: text down the left becomes the axis labels, and a text header names the series.",
    sheet: REGIONS,
    start: "A1",
    chartType: "column",
    answerType: "column",
    typeWhy: "Region sales compare four categories. Switch the chart type to Column.",
    accept: ["A1:B5", "A2:B5"],
    done: "Column A labels the axis and the header names the series Sales. South is tallest.",
    hints: [
        "The chart needs the region names and the sales, plus the header.",
        "Select `A1:B5`, then insert.",
        "Select `A1:B5` and press [[insertChart]].",
    ],
    keys: [
        ["Select the region", "[[selectRegion]]"],
        ["Insert chart", "[[insertChart]]"],
    ],
    solution: buildChart("column", "A1:B5"),
};

const longNames: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "When to turn it sideways",
    task: "Now the same team wants sales for nine products, and some product names run to five or six words.",
    question: "Which of nine products sold most, when the names are long?",
    preview: [
        ["Product", "Sales"],
        ["Compact travel kettle with fold-away handle", "$18,400"],
        ["Insulated steel water bottle, 750 ml", "$15,900"],
        ["…", "…"],
        ["Set of four bamboo cooking utensils", "$4,200"],
    ],
    answer: "bar",
    why: {
        lead: "Bar.",
        detail: "A bar chart is a column chart turned on its side. Each long name gets its own line, and nobody has to tilt their head.",
    },
    wrong: {
        column: {
            lead: "Columns would work for the numbers, but nine long names won't fit under them.",
            detail: "Excel would squeeze them, wrap them or turn them on an angle.",
        },
        line: {
            lead: "A line suggests one product leads to the next.",
            detail: "Products have no order between them.",
        },
        pie: {
            lead: "Nine slices are too many to compare by eye.",
            detail: "The question is which sold most, so the reader needs to rank them.",
        },
        scatter: {
            lead: "Scatter needs two numbers for each product.",
            detail: "Each product has one sales figure.",
        },
    },
    hints: [
        "Think about where the long names would go on each chart.",
        "Which chart gives each label its own line?",
    ],
    solution: [pickChart("bar")],
};

const order: ChoiceStep = {
    format: "choice",
    title: "Order the bars",
    kicker: "Check your understanding",
    cols: 1,
    task: "The bar chart is in, with the products in the order they appear in the price list.",
    question: "What order makes the ranking easiest to read?",
    options: [
        {
            label: "Keep the price list order, so it matches the catalogue",
            why: "That order means nothing to a reader comparing sales. They have to search for the longest bar.",
        },
        {
            label: "Sort the product names from A to Z",
            why: "Alphabetical order helps look up one product, but it scatters the ranking.",
        },
        {
            label: "Sort the data by sales, so the biggest bar sits at the top",
            why: "The reader finds the leader first and reads down the ranking.",
        },
    ],
    answer: 2,
    explain:
        "Sort the source data by sales. Excel draws the first row of a bar chart at the bottom, so sort smallest to largest when you want the largest bar at the top.",
    hints: ["The question asks which sold most, so the order should follow the sales."],
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "column-and-bar",
    title: "Column and bar",
    description: "Compare categories side by side.",
    level: "starter",
    minutes: 6,
    icon: "chart-column",
    access: "pro",
    format: "chart",
    steps: [build, longNames, order],
});
