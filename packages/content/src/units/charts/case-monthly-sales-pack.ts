import type { SheetSpec } from "@cellwise/exercises";
import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { buildChart, MONTHS, pickChart } from "./data";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const ONLINE = [
    8200, 9100, 10400, 11200, 12600, 13100, 14800, 15500, 16900, 18200, 19600, 21400,
] as const;
const STORE = [
    16400, 15900, 16200, 15600, 15100, 14900, 14600, 15200, 14400, 14100, 14700, 15300,
] as const;

const cells: Record<string, string | number> = { A1: "Month", B1: "Online", C1: "In store" };
MONTHS.forEach((m, i) => {
    cells[`A${R(i + 2)}`] = m;
    cells[`B${R(i + 2)}`] = ONLINE[i] ?? 0;
    cells[`C${R(i + 2)}`] = STORE[i] ?? 0;
});
cells["A14"] = "Year";

/** A homeware shop's sales for the year, online and in store. */
const SALES: SheetSpec = {
    sheets: [
        {
            name: "Sales",
            cells,
            formats: {
                ...Object.fromEntries(
                    ["B", "C"].flatMap((c) =>
                        Array.from({ length: 13 }, (_, i) => [c + R(i + 2), cur]),
                    ),
                ),
                A14: { bold: true },
            },
        },
    ],
    rows: 16,
    cols: 5,
    widths: { A: 80, B: 112, C: 112 },
    headers: ["A1:C1"],
    locked: ["A1:C13", "A14"],
    start: "B14",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Build the sales pack",
    where: "Sales!A1",
    minutes: 15,
    text: "A homeware shop sells online and in store. The owner wants a one-page pack for the year: the totals, the right chart built from the right range, and a title that says what happened. Hints are off, but feedback still says what's wrong. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still says what's wrong"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Chart it", "chart-column"],
        ["Predict", "eye"],
        ["Choice", "list-checks"],
    ],
    layout: "center",
};

const totals: GuidedStep = {
    format: "guided",
    title: "Total the year",
    task: "In `B14:C14`, total each channel for the year.",
    start: "B14",
    cells: ["B14", "C14"],
    checks: [
        {
            kind: "value",
            cells: "B14:C14",
            expect: { formula: "=SUM(B2:B13)" },
            formula: true,
            changes: [
                { set: { B13: 25000 }, label: "December's online sales changed to $25,000.00" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "The total should cover all twelve months, rows 2 to 13.",
                },
            },
        },
    ],
    pass: { lead: "Online took $171,000.00 and in store $182,400.00." },
    solution: [
        { do: "enter", cell: "B14", text: "=SUM(B2:B13)" },
        { do: "select", range: "B14:C14" },
        { do: "keys", shortcut: "fillRight" },
    ],
};

const pick: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Choose the chart for each question",
    task: "The owner's main question is how the two channels moved through the year.",
    sheet: "keep",
    question: "How did online and in-store sales change from January to December?",
    preview: [
        ["Month", "Online", "In store"],
        ["Jan", "$8,200", "$16,400"],
        ["Feb", "$9,100", "$15,900"],
        ["…", "…", "…"],
        ["Dec", "$21,400", "$15,300"],
    ],
    answer: "line",
    why: {
        lead: "Line.",
        detail: "Two lines over twelve months show each trend and the point where they cross.",
    },
    wrong: {
        column: {
            lead: "Twenty-four columns make the two trends hard to follow.",
            detail: "The question is about change over time.",
        },
        pie: {
            lead: "A pie can only show one split of one total.",
            detail: "The question follows two channels across twelve months.",
        },
        scatter: {
            lead: "Scatter compares two measurements for each item.",
            detail: "Here the months are a sequence, and the question is about time.",
        },
        bar: {
            lead: "Bars suit ranked categories.",
            detail: "Months read from left to right.",
        },
    },
    solution: [pickChart("line")],
};

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Build it",
    task: "Insert a line chart of both channels by month. Leave the Year row out.",
    sheet: "keep",
    start: "A1",
    chartType: "column",
    answerType: "line",
    typeWhy: "You picked a line chart in the last step. Switch the chart type to Line.",
    accept: ["A1:C13", "A2:C13"],
    done: "Two series named by their headers, January to December along the axis.",
    solution: buildChart("line", "A1:C13"),
};

const crossover: PredictStep = {
    format: "predict",
    title: "Read the chart",
    task: "Read the two lines, or the numbers in the sheet.",
    sheet: "keep",
    question: "In which month did online sales first beat in-store sales?",
    options: ["May", "June", "July", "August"],
    answer: 2,
    explain:
        "In June online took $13,100.00 against $14,900.00 in store. In July online took $14,800.00 against $14,600.00, and stayed ahead from then on.",
    solution: [{ do: "press", key: "3" }],
};

const title: ChoiceStep = {
    format: "choice",
    title: "Title the chart",
    cols: 1,
    task: "The chart goes on the front page of the pack.",
    question: "Which title says one thing the chart shows?",
    options: [
        {
            label: "Online and in-store sales",
            why: "It names the series but leaves the reader to find the point.",
        },
        {
            label: "Online sold more than in store this year",
            why: "Not for the year: in store took $182,400.00 to online's $171,000.00.",
        },
        {
            label: "Sales by month and channel, January to December",
            why: "Accurate, but it describes the chart instead of what it shows.",
        },
        {
            label: "Online overtook in-store sales in July and ended the year 40% ahead",
            why: "December online was $21,400.00 against $15,300.00 in store, about 40% more.",
        },
    ],
    answer: 3,
    explain:
        "A title that states the finding, checked against the numbers, tells the reader what to look for.",
    solution: [{ do: "press", key: "4" }],
};

export default defineExercise({
    slug: "case-monthly-sales-pack",
    title: "Case: Monthly sales pack",
    description: "A timed case: totals, the right chart and a title that says what happened.",
    level: "stretch",
    minutes: 15,
    icon: "files",
    access: "pro",
    format: "case",
    sheet: SALES,
    steps: [intro, totals, pick, build, crossover, title],
});
