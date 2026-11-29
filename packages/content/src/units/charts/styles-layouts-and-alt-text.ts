import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { FormatStep } from "@cellwise/exercises/formats/format";
import { defineExercise } from "../../schema";
import { MONTHS, monthSheet, REVENUE } from "./data";

const money: FormatStep = {
    format: "format",
    title: "Format the source",
    task: "Format the revenue in `B2:B13` as Currency, so it matches the target.",
    concept:
        "A chart takes its number format from the cells it reads. Format the revenue as Currency and the chart's axis and data labels show dollars too.",
    sheet: monthSheet([["Revenue", REVENUE, false]], { start: "B2", editable: true }),
    start: "B2",
    compare: "B2:B13",
    target: Object.fromEntries(
        MONTHS.map((_, i) => [`B${String(i + 2)}`, { number: "currency" as const }]),
    ),
    checks: [{ kind: "format", cells: "B2:B13", number: "currency" }],
    keys: [
        ["Select to the last value", "[[selectToEdgeDown]]"],
        ["Currency", "[[currency]]"],
    ],
    done: {
        lead: "Revenue shows as Currency.",
        detail: "Any chart of these cells now shows dollars on its axis.",
    },
    hints: [
        "Select every revenue value, `B2` to `B13`.",
        "Select `B2:B13` and press [[currency]].",
    ],
    solution: [
        { do: "select", range: "B2:B13" },
        { do: "keys", shortcut: "currency" },
    ],
};

const layout: ChoiceStep = {
    format: "choice",
    title: "Layout or style",
    kicker: "Chart Design",
    cols: 1,
    task: "You want a title, axis titles and the legend at the bottom, without adding each one by hand.",
    question: "Which part of Chart Design does that in one click?",
    options: [
        {
            label: "Chart Styles",
            why: "Chart Styles changes colours, shading and backgrounds. It doesn't decide which elements appear.",
        },
        {
            label: "Change Colors",
            why: "That swaps the colour palette and nothing else.",
        },
        {
            label: "Quick Layout",
            why: "Each Quick Layout is a set of elements and positions: titles, legend, labels and gridlines.",
        },
    ],
    answer: 2,
    explain:
        "Quick Layout sets which elements show and where. Chart Styles sets how they look. Use one of each, then adjust.",
    hints: ["One gallery changes which elements show; the other changes how they look."],
    solution: [{ do: "press", key: "3" }],
};

const altText: ChoiceStep = {
    format: "choice",
    title: "Alt text",
    kicker: "Accessibility",
    cols: 1,
    task: "Someone using a screen reader will open the report. Right-click the chart and choose View Alt Text to describe it.",
    question: "Which description is most useful?",
    options: [
        {
            label: "Chart",
            why: "The screen reader already announces that it's a chart. This adds nothing.",
        },
        {
            label: "Line chart of monthly revenue. It roughly doubles from $18,000 in January to $37,800 in December, with a dip in August.",
            why: "It says what kind of chart it is, what it measures and what the reader should take from it.",
        },
        {
            label: "A blue line on a white background with twelve points and gridlines",
            why: "It describes how the chart looks, not what it shows.",
        },
        {
            label: "Jan $18,000, Feb $21,600, Mar $25,200, Apr $22,200, May $25,800 and the rest",
            why: "Reading out every value is slow, and the point gets lost. Point to the table for the exact figures.",
        },
    ],
    answer: 1,
    explain:
        "Good alt text gives the chart type, what it measures and the finding, in a sentence or two.",
    hints: ["What would someone need to know if they couldn't see the chart at all?"],
    solution: [{ do: "press", key: "2" }],
};

const chartSheet: ChoiceStep = {
    format: "choice",
    title: "A chart on its own sheet",
    kicker: "Chart sheets",
    cols: 1,
    task: "The owner wants the revenue chart full size on its own tab, to print and to flick to in meetings.",
    question: "How do you put the chart on a sheet of its own?",
    options: [
        {
            label: "Select the chart, then Chart Design > Move Chart > New sheet",
            why: "Excel makes a chart sheet that holds only the chart, sized to fill the page.",
        },
        {
            label: "Cut the chart and paste it onto a new blank worksheet",
            why: "The chart moves, but it still floats over the grid at its old size.",
        },
        {
            label: "Drag the chart's corners until it covers the data",
            why: "It's bigger, but it hides the data and prints across several pages.",
        },
    ],
    answer: 0,
    explain:
        "Move Chart puts the chart on a chart sheet, and the chart still reads its data from the original sheet. Select the data and press F11 to create one directly.",
    hints: ["Look in Chart Design for a command that moves the chart."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "styles-layouts-and-alt-text",
    title: "Styles, layouts and alt text",
    description: "Make a chart readable for everyone, and give it a sheet of its own.",
    level: "core",
    minutes: 7,
    icon: "paintbrush",
    access: "pro",
    format: "format",
    steps: [money, layout, altText, chartSheet],
});
