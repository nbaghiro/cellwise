import type { SheetSpec } from "@cellwise/exercises";
import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";
import { buildChart, pickChart } from "./data";

const cur = { number: "currency" } as const;

const SPENDING: SheetSpec = {
    rows: 7,
    cols: 4,
    widths: { A: 110, B: 112 },
    cells: {
        A1: "Area",
        B1: "Spent",
        A2: "Programmes",
        B2: 150000,
        A3: "Fundraising",
        B3: 30000,
        A4: "Admin",
        B4: 20000,
        A5: "Total",
        B5: "=SUM(B2:B4)",
    },
    formats: { B2: cur, B3: cur, B4: cur, B5: cur, A5: { bold: true } },
    headers: ["A1:B1"],
    locked: ["A1:B5"],
    start: "A1",
};

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Build the pie",
    task: "Chart how the year's spending splits between the three areas. Leave the total out.",
    concept:
        "Each slice is one row's share of everything you select. If the total row is in the selection, it becomes a slice as big as all the others put together.",
    sheet: SPENDING,
    start: "A1",
    chartType: "column",
    answerType: "pie",
    typeWhy: "The question is how one total splits. Switch the chart type to Pie.",
    accept: ["A1:B4", "A2:B4"],
    done: "Programmes take three quarters of the pie. The total stays out, so the slices add up to it.",
    hints: [
        "Select the three areas and their amounts, with the header but without row 5.",
        "Select `A1:B4`, switch the type to Pie and insert.",
        "Choose Pie, select `A1:B4` and press [[insertChart]].",
    ],
    keys: [["Insert chart", "[[insertChart]]"]],
    solution: buildChart("pie", "A1:B4"),
};

const suits: ChoiceStep = {
    format: "choice",
    title: "When a pie fits",
    kicker: "Check your understanding",
    cols: 1,
    task: "A pie only works when its slices are parts of one whole.",
    question: "Which of these suits a pie chart?",
    options: [
        {
            label: "Revenue for each of the last twelve months",
            why: "Months are a sequence. A line shows how revenue moved; a pie would hide the order.",
        },
        {
            label: "Survey answers where people could tick more than one option",
            why: "The answers add up to more than the number of people, so they aren't parts of one whole.",
        },
        {
            label: "How a $2,400 grant was spent across three costs",
            why: "Three parts that add up to one known total. That's what a pie is for.",
        },
        {
            label: "This year's sales compared with last year's, by region",
            why: "That compares two totals. Clustered columns put the two years side by side.",
        },
    ],
    answer: 2,
    explain:
        "Use a pie for a few parts of one total, ideally two to five, where one part stands out.",
    hints: ["Look for the parts that add up to a single total."],
    solution: [{ do: "press", key: "3" }],
};

const brands: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Too close to call",
    task: "Market share for eight brands adds up to 100%, but several brands are within a point of each other.",
    question: "Which brands lead the market, when several shares are close?",
    preview: [
        ["Brand", "Share"],
        ["Brand A", "16%"],
        ["Brand B", "15%"],
        ["…", "…"],
        ["Brand H", "8%"],
    ],
    answer: "bar",
    why: {
        lead: "Bar.",
        detail: "The eye compares lengths far better than angles. Sorted bars show which brand is ahead, even by a point.",
    },
    wrong: {
        pie: {
            lead: "The shares do add up to 100%, but eight slices within a point of each other look the same.",
            detail: "A pie only shows the split well when there are a few parts and one stands out.",
        },
        column: {
            lead: "Columns compare lengths too, so they're close.",
            detail: "Sorted bars read from the top down like a ranking, which is what the question asks for.",
        },
        line: {
            lead: "A line suggests the brands follow on from each other.",
            detail: "Brands have no order.",
        },
        scatter: {
            lead: "Scatter needs two numbers for each brand.",
            detail: "Each brand has one share.",
        },
    },
    hints: [
        "The shares add up to 100%, but the question is about ranking close values.",
        "Which is easier to compare: angles or lengths?",
    ],
    solution: [pickChart("bar")],
};

export default defineExercise({
    slug: "pie-used-carefully",
    title: "Pie, used carefully",
    description: "Show parts of one whole, and know when not to.",
    level: "starter",
    minutes: 6,
    icon: "percent",
    access: "pro",
    format: "chart",
    steps: [build, suits, brands],
});
