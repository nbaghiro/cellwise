import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const REPORT_ROWS = [
    ["Sales by region", "", "", ""],
    ["Region", "Q1", "Q2", "Q3"],
    ["North", "12,400", "13,100", "12,950"],
    ["South", "9,850", "10,200", "11,040"],
];

const title: ChoiceStep = {
    format: "choice",
    title: "A title over the table",
    cols: 2,
    task: "**Sales by region** sits in `A1` and should look centred over the four columns of the table, `A1:D1`. People will still sort the table and select its columns.",
    question: "Which option centres it without getting in the way?",
    options: [
        {
            label: "Center Across Selection",
            visual: { kind: "range", rows: REPORT_ROWS, highlight: [0, 0, 0, 3] },
            why: "The title looks centred across A1:D1, and every cell stays separate.",
        },
        {
            label: "Merge & Center",
            visual: { kind: "range", rows: REPORT_ROWS, highlight: [0, 0, 0, 3], color: 2 },
            why: "It looks the same, but A1:D1 becomes one cell. Selecting column B then selects A to D, and copying or sorting near it fails.",
        },
    ],
    answer: 0,
    explain:
        "Select `A1:D1`, open Format Cells from Home > Format and pick **Center Across Selection** under Alignment > Horizontal. It looks like a merge, and the cells stay separate.",
    hints: [
        "One option joins the cells into one. The other only changes where the text sits.",
        "It's on the Alignment tab of Format Cells, in the Horizontal list.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const QUARTER_ROWS = [
    ["Q1", "Jan", "Feb"],
    ["310", "120", "95"],
];

const lostValues: ChoiceStep = {
    format: "choice",
    title: "What a merge keeps",
    cols: 1,
    task: "`A1:C1` holds **Q1**, **Jan** and **Feb**. Someone selects `A1:C1` and clicks Merge & Center.",
    question: "What does the merged cell hold?",
    options: [
        {
            label: "Q1",
            visual: { kind: "range", rows: QUARTER_ROWS, highlight: [0, 0, 0, 0] },
            why: "A merge keeps only the upper-left value and deletes the rest. Excel warns before it does.",
        },
        {
            label: "Q1 Jan Feb",
            why: 'Merge doesn\'t join text. Use `=A1&" "&B1` or TEXTJOIN for that.',
        },
        {
            label: "Feb",
            why: "It's the upper-left cell's value that survives, not the last one.",
        },
    ],
    answer: 0,
    explain:
        "Merging keeps the upper-left value only. Jan and Feb are gone, and unmerging doesn't bring them back, though Undo does.",
    hints: [
        "Excel shows a warning before it merges cells that hold values.",
        "Only one cell's value can survive, and it's the first one.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const sortError: ChoiceStep = {
    format: "choice",
    title: "A sort that won't run",
    cols: 1,
    task: "You sort `A2:D40` by region and Excel stops with: **To do this, all the merged cells need to be the same size.** Some group labels in column A were merged over two rows.",
    question: "What's the fix that keeps the sheet easy to work with?",
    options: [
        {
            label: "Unmerge the labels and fill the label into every row",
            why: "Every row then has its own label, so the sort works and filters and lookups can read column A.",
        },
        {
            label: "Merge every label over two rows so they're all the same size",
            why: "The sort might run, but the rows of each pair still move together, and filters see only the first row of each label.",
        },
        {
            label: "Sort each group by hand",
            why: "That works once, and it has to be done again whenever the data changes.",
        },
    ],
    answer: 0,
    explain:
        "Select the merged cells and click Merge & Center again to unmerge them, then put the label in every row. A list sorts and filters best with one value in every cell.",
    hints: [
        "The message is about merged cells, so the fix starts there.",
        "Sorting needs every row to stand on its own.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "merge-or-centre-across",
    title: "Merge or centre across",
    description: "Centre a title without merging, and undo merges that block a sort.",
    level: "core",
    minutes: 4,
    icon: "merge",
    access: "free",
    format: "choice",
    steps: [title, lostValues, sortError],
});
