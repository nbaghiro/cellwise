import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const formulas: ChoiceStep = {
    format: "choice",
    title: "Formulas after converting",
    cols: 1,
    task: "`G2` totals the Sales table with `=SUM(Sales[Amount])`. You select the table and use Convert to Range on the Table Design tab.",
    question: "What does `G2` hold afterwards?",
    options: [
        {
            label: "=SUM(Sales[Amount]), unchanged",
            why: "The name Sales goes with the table, so the formula can't keep using it.",
        },
        {
            label: "A normal range, such as =SUM($D$2:$D$9)",
            why: "Right. Excel points the formula at the same cells, so the total doesn't change.",
        },
        {
            label: "#REF!",
            why: "Excel rewrites the formulas as it converts, so nothing breaks.",
        },
        {
            label: "The total as a typed number",
            why: "Formulas stay formulas. Only their references change.",
        },
    ],
    answer: 1,
    explain:
        "Excel swaps each structured reference for the cells it covered, written as absolute references. The total stays the same, but rows added later won't be included.",
    hints: [
        "After converting, there's no table called Sales any more.",
        "Excel keeps the formula working by pointing it at the same cells.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const stays: ChoiceStep = {
    format: "choice",
    title: "What stays",
    cols: 1,
    task: "The Sales table had a blue style with banded rows and filter buttons on its headers.",
    question: "After Convert to Range, which of these is still there?",
    options: [
        {
            label: "The style's colours and bands",
            why: "Right. The colours stay on the cells as ordinary formatting.",
        },
        {
            label: "The filter buttons on the headers",
            why: "Filter buttons belong to the table and go with it. You can turn a filter back on from the Data tab.",
        },
        {
            label: "The name Sales",
            why: "The name belongs to the table, so it goes too.",
        },
    ],
    answer: 0,
    explain:
        "Convert to Range keeps the values and the formatting, including the style's colours. The name, the filter buttons and automatic growth go. To remove the colours too, choose the None style before converting.",
    hints: [
        "One of these is just formatting on the cells.",
        "The colours stay put, even though nothing keeps them banded any more.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const when: ChoiceStep = {
    format: "choice",
    title: "When to convert",
    cols: 1,
    task: "Most of the time a table serves you better than a plain range.",
    question: "Which of these is a reason to convert a table to a range?",
    options: [
        {
            label: "To make formulas pick up new rows",
            why: "That's what a table does. A plain range stops doing it.",
        },
        {
            label: "To merge cells across the data, which a table doesn't allow",
            why: "Right. Merge & Center is greyed out inside a table.",
        },
        {
            label: "To sort the data",
            why: "Tables sort well, and they keep each row together as they do.",
        },
        {
            label: "To total a column",
            why: "The table's total row does that, and it follows filters.",
        },
    ],
    answer: 1,
    explain:
        "A few features don't work inside a table, merged cells among them. When you need one, convert the table, then do the job.",
    hints: [
        "Three of these work fine in a table.",
        "Which of them does Excel refuse to do inside a table?",
    ],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "convert-to-range",
    title: "Convert to range",
    description: "What changes in formulas when a table goes back to a range.",
    level: "stretch",
    minutes: 4,
    icon: "rotate-ccw",
    access: "pro",
    format: "choice",
    steps: [formulas, stays, when],
});
