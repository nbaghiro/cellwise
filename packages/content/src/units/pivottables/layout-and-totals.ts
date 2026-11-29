import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const layout: ChoiceStep = {
    format: "choice",
    title: "Report layout",
    cols: 3,
    task: "Store and Product are both in Rows. Finance wants to paste the PivotTable into their own sheet and filter it there, so every row needs its store and product.",
    question: "Which report layout gives them that?",
    options: [
        {
            label: "Compact form",
            visual: {
                kind: "range",
                rows: [
                    ["Row Labels", "Revenue"],
                    ["Downtown", "$53,984"],
                    ["  Coffee", "$22,420"],
                    ["  Tea", "$5,807"],
                ],
                highlight: [1, 0, 3, 0],
            },
            why: "Stores and products share one column, so a filter on it mixes them up. It's the default because it's narrow.",
        },
        {
            label: "Outline form",
            visual: {
                kind: "range",
                rows: [
                    ["Store", "Product", "Revenue"],
                    ["Downtown", "", "$53,984"],
                    ["", "Coffee", "$22,420"],
                    ["", "Tea", "$5,807"],
                ],
                highlight: [1, 0, 3, 0],
            },
            why: "Each field gets a column, but the store name shows once and the cells below it are blank.",
        },
        {
            label: "Tabular form, repeat all item labels",
            visual: {
                kind: "range",
                rows: [
                    ["Store", "Product", "Revenue"],
                    ["Downtown", "Coffee", "$22,420"],
                    ["Downtown", "Tea", "$5,807"],
                    ["Downtown", "Pastries", "$9,353"],
                ],
                highlight: [1, 0, 3, 1],
            },
            why: "Every row carries its store and product, which is what a pasted list needs.",
        },
    ],
    answer: 2,
    explain:
        "Design, then Report Layout, then Show in Tabular Form, and Repeat All Item Labels from the same menu. Turn subtotals off as well, so no total rows end up in the list.",
    hints: ["Look for the layout where no label cell is blank."],
    solution: [{ do: "press", key: "3" }],
};

const subtotals: ChoiceStep = {
    format: "choice",
    title: "No subtotal rows",
    cols: 1,
    task: "With Store and Product in Rows, a subtotal row follows each store. You want just the products and the grand total.",
    question: "How do you remove the subtotals?",
    options: [
        {
            label: "Select the subtotal rows and delete them",
            why: "Excel won't let you delete part of a PivotTable. It says it can't change that part.",
        },
        {
            label: "Design, then Subtotals, then Do Not Show Subtotals",
            why: "That hides every subtotal and keeps the grand total.",
        },
        {
            label: "Take Store out of Rows",
            why: "The subtotals go, but so do the stores, and each product becomes one total for the whole chain.",
        },
    ],
    answer: 1,
    explain:
        "Subtotals and grand totals are settings on the Design tab. The same menu can show subtotals at the top of each group instead of the bottom.",
    hints: ["Totals are a setting, not cells you edit."],
    solution: [{ do: "press", key: "2" }],
};

const grand: ChoiceStep = {
    format: "choice",
    title: "Grand totals for rows",
    cols: 1,
    task: "Store is in Rows and Product in Columns, so there's a Grand Total column on the right and a Grand Total row at the bottom. You set Grand Totals to **On for Rows Only**.",
    question: "What goes?",
    options: [
        {
            label: "The Grand Total column on the right",
            why: "That column totals each row, so it's the one On for Rows Only keeps.",
        },
        {
            label: "The Grand Total row at the bottom",
            why: "Rows Only keeps a total for every row, which is the right-hand column. The bottom row totals the columns, so it goes.",
        },
        {
            label: "Both",
            why: "That's what Off for Rows and Columns does.",
        },
    ],
    answer: 1,
    explain:
        "Read the setting as which lines get a total. On for Rows Only gives each store row its total, on the right, and drops the totals under each product column.",
    hints: ["Which of the two totals belongs to a row?"],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "layout-and-totals",
    title: "Layout and totals",
    description: "Report layouts, subtotals and grand totals.",
    level: "core",
    minutes: 6,
    icon: "layout-panel-left",
    access: "pro",
    format: "pivot",
    steps: [layout, subtotals, grand],
});
