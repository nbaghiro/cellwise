import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const selection: ChoiceStep = {
    format: "choice",
    title: "Print just the selection",
    cols: 2,
    task: "You've selected `A1:D10` and want only that on paper. The sheet's print area should stay as it is for next time.",
    question: "Which setting in File > Print does that?",
    options: [
        {
            label: "Print Selection",
            why: "It prints the selected cells this once and leaves the print area alone.",
        },
        {
            label: "Print Active Sheets",
            why: "That prints the sheet, or its print area when one is set, not your selection.",
        },
        {
            label: "Print Entire Workbook",
            why: "That prints every sheet in the file.",
        },
        {
            label: "Ignore Print Area",
            why: "That prints the whole sheet as if no print area were set.",
        },
    ],
    answer: 0,
    explain:
        "The first setting under Settings in File > Print chooses what prints. Print Selection is the one-off; a print area is the setting that stays.",
    hints: ["You want something that lasts for one print only.", "Its name says what it prints."],
    solution: [{ do: "press", key: "1" }],
};

const headings: ChoiceStep = {
    format: "choice",
    title: "Print the row and column labels",
    cols: 1,
    task: "A reviewer wants to point at cells on the printout by their address, such as C12.",
    question: "Which setting prints the column letters and row numbers?",
    options: [
        {
            label: "Page Layout > Sheet Options > Headings: Print",
            why: "It prints A, B, C across the top and 1, 2, 3 down the side of each page.",
        },
        {
            label: "Page Layout > Sheet Options > Gridlines: Print",
            why: "That prints the lines between cells, but not the letters and numbers.",
        },
        {
            label: "View > Headings",
            why: "That shows or hides them on screen only.",
        },
    ],
    answer: 0,
    explain:
        "Headings and gridlines each have a View box for the screen and a Print box for paper. Ticking Print for both makes a printout that reads like the sheet.",
    hints: [
        "The screen and the printout have separate settings.",
        "Excel calls the letters and numbers headings.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const grouped: ChoiceStep = {
    format: "choice",
    title: "Print three sheets at once",
    cols: 1,
    task: "The workbook has a sheet each for January, February and March. You want all three printed in one go, and nothing else in the file.",
    question: "What's the quickest way?",
    options: [
        {
            label: "Ctrl+click the three tabs (Cmd+click on a Mac), then print Active Sheets",
            why: "Clicked together, the tabs are grouped, and Active Sheets prints every sheet in the group.",
        },
        {
            label: "Print Entire Workbook",
            why: "That prints every sheet in the file, including any you didn't want.",
        },
        {
            label: "Copy the three sheets into one and print it",
            why: "It works, but it's slower and leaves a copy of the data to keep in step.",
        },
    ],
    answer: 0,
    explain:
        "While sheets are grouped, page setup changes apply to all of them too. Right-click a tab and choose Ungroup Sheets when you're done, or your next edit lands on every sheet.",
    hints: ["You can select more than one sheet tab.", "Active Sheets means every selected sheet."],
    solution: [{ do: "press", key: "1" }],
};

const collate: ChoiceStep = {
    format: "choice",
    title: "Copies in order",
    cols: 1,
    task: "You need 10 copies of a 3-page report for a meeting, each one ready to staple.",
    question: "Which setting prints pages 1, 2, 3, then 1, 2, 3 again?",
    options: [
        {
            label: "Collated",
            why: "Each copy prints in full before the next starts, so you can staple them straight away.",
        },
        {
            label: "Uncollated",
            why: "That prints ten of page 1, then ten of page 2, and you sort them by hand.",
        },
        {
            label: "Print on both sides",
            why: "That saves paper, but it doesn't set the order of the copies.",
        },
    ],
    answer: 0,
    explain:
        "Collated is the default in File > Print. Check it alongside the number of copies before you print a stack.",
    hints: ["Think about the order the pages come out in.", "To collate is to put pages in order."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "print-settings",
    title: "Print settings",
    description: "Print the selection, the labels, several sheets and copies in order.",
    level: "stretch",
    minutes: 5,
    icon: "sliders-horizontal",
    access: "pro",
    format: "choice",
    steps: [selection, headings, grouped, collate],
});
