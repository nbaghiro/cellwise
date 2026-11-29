import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const inputStyle: ChoiceStep = {
    format: "choice",
    title: "Pick a built-in style",
    cols: 2,
    task: "Cell styles are named sets of formatting in Home > Cell Styles: font, fill, border and number format applied in one click. A pricing sheet has three cells people are meant to type into.",
    question: "Which built-in style is made for those cells?",
    options: [
        {
            label: "Input",
            why: "Input gives an orange fill and a border, and it's the style Excel suggests for cells people change.",
        },
        {
            label: "Calculation",
            why: "Calculation is for cells that hold formulas, which people shouldn't type over.",
        },
        {
            label: "Output",
            why: "Output marks results, such as the final price.",
        },
        {
            label: "Note",
            why: "Note is for explanations beside the data.",
        },
    ],
    answer: 0,
    explain:
        "Input, Calculation and Output come as a set, so a sheet can show at a glance what to type, what's worked out and what the answer is.",
    hints: [
        "The style's name says what the cell is for.",
        "Cells people type into are the sheet's inputs.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const modify: ChoiceStep = {
    format: "choice",
    title: "Change a style once",
    cols: 1,
    task: "Forty headings across a workbook use the **Heading 2** style. You right-click Heading 2 in the gallery, choose Modify and change its font colour to dark blue.",
    question: "What happens to the forty headings?",
    options: [
        {
            label: "They all turn dark blue",
            why: "Every cell with the style follows it, which is the point of a style.",
        },
        {
            label: "Only headings formatted after the change turn blue",
            why: "Cells keep their link to the style, so the change reaches the ones already there.",
        },
        {
            label: "Nothing until you apply the style again",
            why: "There's no need to reapply it. Changing the style updates every cell that uses it.",
        },
    ],
    answer: 0,
    explain:
        "A style is applied by name, so changing the style changes every cell that uses it. Formatting cells by hand would mean finding all forty.",
    hints: ["Think about what the cells share.", "The cells are linked to the style by its name."],
    solution: [{ do: "press", key: "1" }],
};

const statusColours: ChoiceStep = {
    format: "choice",
    title: "Styles or rules",
    cols: 1,
    task: "A project list has a Status column that changes every week. You want **Late** in red and **Done** in green.",
    question: "What should colour the Status cells?",
    options: [
        {
            label: "The Bad and Good cell styles",
            why: "A style stays where you put it. When a status changes from Late to Done, the cell stays red.",
        },
        {
            label: "A conditional formatting rule",
            why: "A rule looks at the value every time it changes, so the colour always matches the status.",
        },
        {
            label: "A fill colour on each cell",
            why: "Like a style, a fill doesn't follow the value. Someone would have to recolour cells every week.",
        },
    ],
    answer: 1,
    explain:
        "Use cell styles for what a cell is, such as a heading or an input. Use conditional formatting for what a value says, because it changes with the data.",
    hints: [
        "The statuses change every week.",
        "One option reads the cell's value each time it changes.",
    ],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "cell-styles",
    title: "Cell styles",
    description: "Named formatting you apply in one click and change in one place.",
    level: "core",
    minutes: 4,
    icon: "paint-bucket",
    access: "free",
    format: "choice",
    steps: [inputStyle, modify, statusColours],
});
