import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const hashes: ChoiceStep = {
    format: "choice",
    title: "A cell full of #",
    cols: 1,
    task: "After you apply the Currency format to column C, one cell shows **#######** instead of **$1,284,500.00**.",
    question: "What does the ##### mean?",
    options: [
        {
            label: "The column is too narrow to show the number",
            why: "Excel won't cut a number short, because a partial number would be misleading, so it fills the cell with # instead.",
        },
        {
            label: "The formula has an error",
            why: "Errors show a code such as #VALUE! or #DIV/0!. A row of # alone is about width.",
        },
        {
            label: "The value was deleted",
            why: "The value is still there. Click the cell and it shows in the formula bar.",
        },
    ],
    answer: 0,
    explain:
        "Widen the column and the number appears. Text spills into the next cell or gets cut off, but numbers and dates show # until they fit.",
    hints: [
        "The format added a dollar sign, commas and two decimals.",
        "Look at the formula bar: the value is still there.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const autofit: ChoiceStep = {
    format: "choice",
    title: "Fit the longest entry",
    cols: 1,
    task: "Column A holds product names of very different lengths. You want it exactly as wide as the longest one.",
    question: "What's the quickest way?",
    options: [
        {
            label: "Drag the column edge until it looks right",
            why: "That works, but you have to judge it by eye, and a longer name further down can still be cut off.",
        },
        {
            label: "Double-click the right edge of the column A header",
            why: "A double-click on the boundary AutoFits the column to its longest entry.",
        },
        {
            label: "Turn on Wrap Text",
            why: "Wrap Text keeps the width and adds lines, which makes the rows taller instead.",
        },
    ],
    answer: 1,
    explain:
        "Double-clicking the boundary to the right of a column letter is AutoFit Column Width. Select several columns first and one double-click fits each of them.",
    hints: [
        "Excel can measure the entries for you.",
        "Try the line between the column letters A and B.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const sameWidth: ChoiceStep = {
    format: "choice",
    title: "Twelve columns, one width",
    cols: 1,
    task: "Columns B to M hold January to December. You want all twelve exactly 12 characters wide.",
    question: "How do you set them in one go?",
    options: [
        {
            label: "Select B to M, right-click a header and choose Column Width, then type 12",
            why: "Column Width applies to every selected column at once, to the exact value you type.",
        },
        {
            label: "Set column B to 12, then do the same for each of the others",
            why: "That works, but it repeats the same steps for eleven more columns.",
        },
        {
            label: "AutoFit the twelve columns",
            why: "AutoFit sizes each column to its own longest entry, so they'd end up with different widths.",
        },
    ],
    answer: 0,
    explain:
        "Select the column headers B to M, then Home > Format > Column Width, or right-click a selected header. Row Height works the same way for rows.",
    hints: [
        "Anything you do with several columns selected applies to all of them.",
        "The exact value is set in a small dialog box, not by dragging.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "row-height-and-column-width",
    title: "Row height and column width",
    description: "Read #####, AutoFit a column and set exact sizes.",
    level: "stretch",
    minutes: 4,
    icon: "arrow-left-right",
    access: "free",
    format: "choice",
    steps: [hashes, autofit, sameWidth],
});
