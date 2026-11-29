import type { SheetSpec } from "@cellwise/exercises";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);
const COLS = ["B", "C", "D", "E", "F", "G"];
const ROWS = [2, 3, 4, 5, 6];

const SHOPS: readonly (readonly [string, ...number[]])[] = [
    ["Harbour", 31200, 29800, 33400, 35100, 36900, 38200],
    ["Market St", 24600, 25100, 23800, 22900, 21700, 20400],
    ["Old Town", 18900, 21400, 19800, 22600, 21900, 24800],
    ["Station", 41800, 40200, 42600, 41100, 43900, 42400],
    ["Riverside", 12300, 13900, 15200, 16800, 18100, 19700],
];

const cells: Record<string, string | number> = {
    A1: "Shop",
    B1: "Jan",
    C1: "Feb",
    D1: "Mar",
    E1: "Apr",
    F1: "May",
    G1: "Jun",
    H1: "Trend",
    I1: "Change",
};
SHOPS.forEach(([shop, ...months], i) => {
    cells[`A${R(i + 2)}`] = shop;
    months.forEach((v, m) => {
        cells[`${COLS[m] ?? "B"}${R(i + 2)}`] = v;
    });
});

const SALES: SheetSpec = {
    rows: 8,
    cols: 9,
    widths: { A: 96, H: 120, I: 84 },
    cells,
    formats: {
        ...Object.fromEntries(COLS.flatMap((c) => ROWS.map((r) => [c + R(r), cur]))),
        ...Object.fromEntries(ROWS.map((r) => [`I${R(r)}`, pct])),
    },
    headers: ["A1:I1"],
    locked: ["A1:I1", "A2:G6"],
    start: "I2",
};

const change: GuidedStep = {
    format: "guided",
    title: "The number beside the trend",
    task: "In `I2:I6`, work out each shop's change from January to June as a share of January.",
    concept:
        "A sparkline shows the shape of a row, and a number beside it gives the size. Column H is where the sparklines will go; column I holds the change.",
    start: "I2",
    cells: ["I2", "I3", "I4", "I5", "I6"],
    checks: [
        {
            kind: "value",
            cells: "I2:I6",
            expect: { formula: "=(G2-B2)/B2" },
            formula: true,
            changes: [{ set: { G3: 26000 }, label: "Market St's June changed to $26,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Take January from June first, in brackets, then divide by January.",
                },
            },
        },
    ],
    pass: {
        lead: "Riverside grew 60%; Market St fell 17%.",
        detail: "Next, the sparklines show how each shop got there.",
    },
    hints: [
        "The change is June less January, divided by January.",
        "In `I2`, type `=(G2-B2)/B2`, then fill down.",
        "`=(G2-B2)/B2` in `I2`, then select `I2:I6` and press [[fillDown]].",
    ],
    keys: [["Fill down", "[[fillDown]]"]],
    solution: [
        { do: "enter", cell: "I2", text: "=(G2-B2)/B2" },
        { do: "select", range: "I2:I6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const insert: ChoiceStep = {
    format: "choice",
    title: "Insert the sparklines",
    kicker: "Sparklines",
    cols: 1,
    task: "A sparkline is a tiny chart that lives inside one cell. You want one per shop in `H2:H6`.",
    question: "Which steps add them?",
    options: [
        {
            label: "Select H2:H6, then Insert > Sparklines > Line, with B2:G6 as the data range",
            why: "Excel draws one sparkline per row of the data range, each in its own cell of the location range.",
        },
        {
            label: "Select B2:G6, then Insert > Line chart, and shrink the chart to fit column H",
            why: "That's one ordinary chart with five lines, floating over the grid. It won't sort, filter or move with the rows.",
        },
        {
            label: "Type =SPARKLINE(B2:G2) in H2 and fill down",
            why: "Excel has no SPARKLINE function. Sparklines are inserted from the Insert tab.",
        },
    ],
    answer: 0,
    explain:
        "Sparklines belong to the cells they sit in, so they move, sort and fill with their rows. Delete one with Sparkline > Clear, not the Delete key.",
    hints: ["A sparkline sits in a cell, so you choose the cells first."],
    solution: [{ do: "press", key: "1" }],
};

const scale: ChoiceStep = {
    format: "choice",
    title: "Compare fairly",
    kicker: "Sparkline axes",
    cols: 1,
    task: "Station sells about $42,000 a month and Riverside about $16,000. By default each sparkline scales to its own row.",
    question: "What does that mean for the sparklines in column H?",
    options: [
        {
            label: "They show how each shop sells against the others",
            why: "Each one is scaled to its own row, so heights can't be compared between shops.",
        },
        {
            label: "Station's line is the tallest, because it sells most",
            why: "Every sparkline fills its cell. Station's small wobbles look as big as Riverside's steady climb.",
        },
        {
            label: "Each shows the shape of its own row, so set the same axis for all to compare sizes",
            why: "Right. Sparkline > Axis > Same for All Sparklines puts every row on one scale.",
        },
    ],
    answer: 2,
    explain:
        "Leave each sparkline on its own scale to compare shapes, such as rising or falling. Set the same minimum and maximum for all when sizes matter.",
    hints: ["Think about what a sparkline's height is measured against."],
    solution: [{ do: "press", key: "3" }],
};

const type: ChoiceStep = {
    format: "choice",
    title: "Pick the type",
    kicker: "Sparkline types",
    cols: 1,
    task: "Another sheet records whether each shop made a profit or a loss each month, as positive and negative amounts.",
    question: "Which sparkline type shows profit or loss most clearly?",
    options: [
        {
            label: "Line",
            why: "A line shows the trend, but crossing zero is easy to miss in a cell this small.",
        },
        {
            label: "Win/Loss",
            why: "Each month is a block above or below the middle, so profit and loss read at a glance.",
        },
        {
            label: "Column",
            why: "Columns show size as well. When the question is only profit or loss, Win/Loss is clearer.",
        },
    ],
    answer: 1,
    explain:
        "Line suits trends, Column suits amounts, and Win/Loss suits anything that's simply up or down. Turn on High Point or Negative Points to mark the months that matter.",
    hints: ["The question is only above or below zero."],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "sparklines",
    title: "Sparklines",
    description: "Tiny charts in cells, next to the numbers they summarise.",
    level: "stretch",
    minutes: 6,
    icon: "activity",
    access: "pro",
    format: "guided",
    sheet: SALES,
    steps: [change, insert, scale, type],
});
