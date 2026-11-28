import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { ConceptStep } from "@cellwise/exercises/formats/concept";
import { defineExercise } from "../../schema";

const links: ConceptStep = {
    format: "concept",
    illus: "links",
    title: "Links to another workbook",
    idea: "A formula can read a cell in another file. The workbook's name goes in square brackets before the sheet, in single quotes when it has a space: `='[Budget 2026.xlsx]Q1'!$B$4`. Excel keeps the last value it read, so the link still shows a number while the other file is closed.",
    task: "Pick each thing that can happen to the budget file and watch the link.",
};

const inserted: ChoiceStep = {
    format: "choice",
    title: "Rows added while it's closed",
    cols: 1,
    task: "Report.xlsx reads the Q1 total with `='[Budget 2026.xlsx]Q1'!$B$4`. With Report closed, a colleague inserts a row at the top of Q1 in the budget, so the total moves to `B5`.",
    question: "What does the link read the next time Report updates?",
    options: [
        {
            label: "B4, which now holds a different line",
            why: "A link only follows rows and columns that move while both workbooks are open. Report wasn't open, so it still reads B4.",
        },
        {
            label: "B5, the total's new place",
            why: "That happens only when both files are open as the row goes in.",
        },
        {
            label: "#REF!, because the cell moved",
            why: "B4 still exists, so there's nothing for Excel to flag. It reads whatever is there now.",
        },
    ],
    answer: 0,
    explain:
        "The link reads `B4`, which now holds the line above the total, and nothing warns you. Open both files before changing the source, or link to a named range, which moves with its cells.",
    hints: [
        "Think about whether Report could see the row being inserted.",
        "A link is updated only by the workbooks that are open when the change happens.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const renamed: ChoiceStep = {
    format: "choice",
    title: "The file is renamed",
    cols: 1,
    task: "Budget 2026.xlsx is renamed to Budget 2026 final.xlsx. Then someone opens Report.xlsx.",
    question: "What happens to the link?",
    options: [
        {
            label: "It follows the new name on its own",
            why: "Excel doesn't know about the rename, so the link still points at the old file name.",
        },
        {
            label: "Excel warns it can't update the link and keeps the last value",
            why: "The number shown is the last one Excel read, and it won't change until the link points at the new file.",
        },
        {
            label: "Every linked cell shows 0",
            why: "Excel keeps the last values it read rather than clearing them.",
        },
    ],
    answer: 1,
    explain:
        "Open Data > Workbook Links and use Change source to point the link at the renamed file. Until then the figures in Report are the last ones Excel read.",
    hints: [
        "The link stores the old file name.",
        "Excel keeps showing values it read before, even when it can't find the file.",
    ],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "other-workbooks",
    title: "Other workbooks",
    description: "Links to other files, and what breaks them.",
    level: "stretch",
    minutes: 4,
    icon: "file-symlink",
    access: "pro",
    format: "concept",
    steps: [links, inserted, renamed],
});
