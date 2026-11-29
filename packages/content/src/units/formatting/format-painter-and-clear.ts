import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const sticky: ChoiceStep = {
    format: "choice",
    title: "Paint more than once",
    cols: 1,
    task: "`C2` has the look you want: bold, currency, a fill. You want the same look on `C5`, `C9` and `C14`, which aren't next to each other.",
    question: "What's the quickest way with Format Painter?",
    options: [
        {
            label: "Double-click Format Painter, click each cell, then press Esc",
            why: "A double-click keeps Format Painter on, so you can paint as many cells as you like until you press Esc.",
        },
        {
            label: "Click Format Painter once, then click each cell",
            why: "A single click paints once and turns off, so you'd have to go back to `C2` for every cell.",
        },
        {
            label: "Copy `C2` and paste it into each cell",
            why: "A plain paste copies the value as well and overwrites what's in those cells.",
        },
    ],
    answer: 0,
    explain:
        "Select `C2`, double-click Format Painter on the Home tab, click `C5`, `C9` and `C14`, then press Esc. Only the formatting is copied.",
    hints: ["One click paints once.", "Format Painter stays on when you start it a different way."],
    solution: [{ do: "press", key: "1" }],
};

const deleteKeepsFormat: PredictStep = {
    format: "predict",
    title: "Delete keeps the format",
    task: "`B2` held 45 in the Currency format. Someone selected it, pressed Delete and typed 0.5.",
    sheet: {
        rows: 3,
        cols: 2,
        cells: { A1: "Item", B1: "Amount", A2: "Rate" },
        formats: { B2: cur },
        widths: { A: 100 },
        headers: ["A1:B1"],
        start: "B2",
    },
    question: "What does `B2` show?",
    options: ["0.5", "$0.50", "50%", "$45.00"],
    answer: 1,
    reveal: [["B2", "0.5"]],
    explain:
        "Delete clears the contents and leaves the format behind, so 0.5 shows as $0.50. To remove both, use Home > Clear > Clear All.",
    solution: [{ do: "press", key: "2" }],
};

const clearFormats: ChoiceStep = {
    format: "choice",
    title: "Strip the formatting",
    cols: 1,
    task: "An imported report has fills, borders, fonts and odd number formats everywhere. You want to keep every value and start the formatting again.",
    question: "Which command does that?",
    options: [
        {
            label: "Home > Clear > Clear Formats",
            why: "Clear Formats resets every cell to General with no fills or borders, and keeps the values and formulas.",
        },
        {
            label: "Home > Clear > Clear All",
            why: "Clear All removes the values as well as the formatting.",
        },
        {
            label: "Select the cells and press Delete",
            why: "Delete removes the values and leaves the formatting, which is the opposite of what you want.",
        },
    ],
    answer: 0,
    explain:
        "Clear Formats removes formatting only. Clear Contents and Delete remove values only, and Clear All removes both.",
    hints: ["You want to keep the values.", "Look for the option named after what it removes."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "format-painter-and-clear",
    title: "Format Painter and clear",
    description: "Copy a look to other cells, and clear formatting without losing values.",
    level: "stretch",
    minutes: 4,
    icon: "paintbrush",
    access: "free",
    format: "choice",
    steps: [sticky, deleteKeepsFormat, clearFormats],
});
