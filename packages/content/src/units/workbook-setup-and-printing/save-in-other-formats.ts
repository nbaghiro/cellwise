import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const pdf: ChoiceStep = {
    format: "choice",
    title: "Send it to read",
    cols: 2,
    task: "A client needs the quarterly report to read and print. They shouldn't be able to change the numbers, and they may not have Excel.",
    question: "Which format do you send?",
    options: [
        {
            label: "PDF",
            why: "A PDF opens almost anywhere and prints the pages as your page setup laid them out.",
        },
        {
            label: ".xlsx",
            why: "They'd need Excel or a viewer, and they could change any number.",
        },
        {
            label: ".csv",
            why: "A CSV keeps one sheet's values as plain text, without formatting or pages.",
        },
        {
            label: ".xlsm",
            why: "That's a workbook with macros. It's still editable, and some mail systems block it.",
        },
    ],
    answer: 0,
    explain:
        "File > Save As, or File > Export, offers PDF. Its Options button lets you save the selection, the active sheet or the whole workbook.",
    hints: [
        "They need to read and print, not edit.",
        "Pick the format that keeps your page setup.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const csv: ChoiceStep = {
    format: "choice",
    title: "What a CSV keeps",
    cols: 1,
    task: "You save a workbook with three sheets, formulas and formatting as CSV (comma delimited), with the Summary sheet active.",
    question: "What's in the file?",
    options: [
        {
            label: "The values on the Summary sheet, as plain text",
            why: "A CSV holds one sheet. Formulas are saved as their results, and formatting is dropped.",
        },
        {
            label: "All three sheets, one after another",
            why: "A CSV can't hold more than one sheet. Excel warns that only the active one is saved.",
        },
        {
            label: "The Summary sheet with its formulas",
            why: "Only the values are written, so the file can't recalculate.",
        },
    ],
    answer: 0,
    explain:
        "Keep the .xlsx as your working copy and save a CSV for the system that needs it. Values are written as they show, so a rounded format can cut digits off.",
    hints: [
        "CSV stands for comma-separated values.",
        "Plain text has no room for sheets, formulas or formats.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const macros: ChoiceStep = {
    format: "choice",
    title: "Keep the macros",
    cols: 2,
    task: "Your workbook has a macro that tidies the monthly import. You're about to save it.",
    question: "Which format keeps the macro?",
    options: [
        {
            label: ".xlsm",
            why: "The m stands for macro-enabled. The macro is saved with the workbook.",
        },
        {
            label: ".xlsx",
            why: "An .xlsx can't hold macros. Excel warns you, and saving removes them.",
        },
        {
            label: ".xltx",
            why: "That's a template without macros. The macro-enabled template is .xltm.",
        },
        {
            label: ".csv",
            why: "A CSV holds values only, so the macro and everything else but one sheet's data is gone.",
        },
    ],
    answer: 0,
    explain:
        "Excel blocks macros in files from the internet until you trust them, so tell people why your .xlsm needs them.",
    hints: ["Look at the last letter of each extension.", "One of them is named for macros."],
    solution: [{ do: "press", key: "1" }],
};

const template: ChoiceStep = {
    format: "choice",
    title: "A fresh copy each month",
    cols: 1,
    task: "You've built a monthly expense sheet with the layout, formulas and print settings ready. Each month should start from a clean copy.",
    question: "How do you save it?",
    options: [
        {
            label: "As an Excel Template (.xltx)",
            why: "Opening a template makes a new, unsaved workbook from it, so the original stays clean.",
        },
        {
            label: "As an .xlsx called Expenses blank",
            why: "It works if everyone remembers to Save As first. Saving over it by mistake loses the blank.",
        },
        {
            label: "As a PDF",
            why: "A PDF can be printed and filled in by hand, but not used as a sheet.",
        },
    ],
    answer: 0,
    explain:
        "Templates saved to your personal templates folder show up under File > New > Personal.",
    hints: [
        "You want a file that opens as a copy of itself.",
        "Excel has a format made for starting points.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "save-in-other-formats",
    title: "Save in other formats",
    description: "PDF, CSV, macro-enabled workbooks and templates, and what each one keeps.",
    level: "stretch",
    minutes: 5,
    icon: "files",
    access: "pro",
    format: "choice",
    steps: [pdf, csv, macros, template],
});
