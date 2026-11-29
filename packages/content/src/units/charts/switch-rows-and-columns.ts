import type { SheetSpec } from "@cellwise/exercises";
import type { ChartStep } from "@cellwise/exercises/formats/chart";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";
import { buildChart } from "./data";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const ROWS: readonly (readonly [string, number, number, number, number])[] = [
    ["North", 41200, 44800, 47100, 52300],
    ["South", 56300, 58900, 61900, 60400],
    ["East", 37800, 36100, 39400, 42700],
    ["West", 49500, 52800, 55100, 58600],
    ["Central", 33100, 35600, 34900, 38200],
    ["Coast", 28700, 31400, 36800, 41500],
];

const cells: Record<string, string | number> = {
    A1: "Region",
    B1: "Q1",
    C1: "Q2",
    D1: "Q3",
    E1: "Q4",
};
ROWS.forEach(([region, ...quarters], i) => {
    cells[`A${R(i + 2)}`] = region;
    quarters.forEach((v, q) => {
        cells[`${["B", "C", "D", "E"][q] ?? "B"}${R(i + 2)}`] = v;
    });
});

const QUARTERS: SheetSpec = {
    rows: 9,
    cols: 6,
    widths: { A: 96, B: 96, C: 96, D: 96, E: 96 },
    cells,
    formats: Object.fromEntries(
        ["B", "C", "D", "E"].flatMap((c) => [2, 3, 4, 5, 6, 7].map((r) => [c + R(r), cur])),
    ),
    headers: ["A1:E1"],
    locked: ["A1:E7"],
    start: "A1",
};

const build: ChartStep = {
    format: "chart",
    mode: "build",
    title: "Chart the whole table",
    task: "Select the whole table, `A1:E7`, and insert a column chart.",
    concept:
        "With more rows than columns, Excel makes each column a series and puts the row labels along the axis.",
    sheet: QUARTERS,
    start: "A1",
    chartType: "column",
    answerType: "column",
    typeWhy: "Keep this one as a column chart.",
    accept: ["A1:E7"],
    done: "Regions run along the axis and each quarter is a series, one colour each.",
    hints: [
        "Select every region and every quarter, with the header row.",
        "Select `A1:E7` and insert.",
        "Select `A1:E7` and press [[insertChart]].",
    ],
    keys: [
        ["Select the region", "[[selectRegion]]"],
        ["Insert chart", "[[insertChart]]"],
    ],
    solution: buildChart("column", "A1:E7"),
};

const question: ChoiceStep = {
    format: "choice",
    title: "Which way round?",
    kicker: "Check your understanding",
    cols: 1,
    task: "The sales director asks how each region did from one quarter to the next.",
    question: "What should change on the chart?",
    options: [
        {
            label: "Rebuild the table with quarters down the side and regions across the top",
            why: "That works, but it means retyping the data. The chart can swap the two without touching the sheet.",
        },
        {
            label: "Use Switch Row/Column, so the quarters go along the axis and each region is a series",
            why: "Each region becomes a colour, and its columns step through Q1 to Q4 side by side.",
        },
        {
            label: "Nothing. Each region's four columns already show its quarters",
            why: "They do, but in four colours that change at every region. Following one region through the year means reading the legend each time.",
        },
    ],
    answer: 1,
    explain:
        "Select the chart and use Chart Design > Switch Row/Column. The data stays where it is; only the way the chart reads it changes.",
    hints: ["The question follows one region through the quarters."],
    solution: [{ do: "press", key: "2" }],
};

const after: PredictStep = {
    format: "predict",
    title: "After the switch",
    task: "You've switched rows and columns on the chart of `A1:E7`.",
    sheet: "keep",
    question: "How many series does the chart have now?",
    options: ["4, one per quarter", "6, one per region", "24, one per cell", "1, the whole table"],
    answer: 1,
    explain:
        "After the switch, each row is a series. Six regions make six series, and Q1 to Q4 run along the axis.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "switch-rows-and-columns",
    title: "Switch rows and columns",
    description: "Choose which way round the chart reads the data.",
    level: "core",
    minutes: 6,
    icon: "arrow-left-right",
    access: "pro",
    format: "chart",
    steps: [build, question, after],
});
