import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { tableCells } from "./orders";

/** An order form people have already typed into. */
const FORM: SheetSpec = {
    rows: 10,
    cols: 4,
    cells: tableCells(
        ["Item", "Size", "Qty", "Allowed"],
        [
            ["Notebook", "Small", 12],
            ["Pens", "Small", 0],
            ["Stapler", "Medium", 7],
            ["Folders", "Large", 2.5],
            ["Tape", "Small", 60],
            ["Labels", "Medium", 25],
            ["Binder", "Large", 3],
            ["Markers", "Small", 18],
        ],
    ),
    widths: { A: 100, B: 80, C: 60, D: 80 },
    headers: ["A1:D1"],
    locked: ["A1:D1", "A2:C9"],
    start: "D2",
};

const pick: ChoiceStep = {
    format: "choice",
    title: "Pick the rule",
    cols: 1,
    task: "Quantities in column `C` must be whole numbers from 1 to 50. You select `C2:C9` and open Data > Data Validation.",
    question: "Which rule do you set?",
    options: [
        {
            label: "Allow: Whole number, between 1 and 50",
            why: "Whole number refuses 2.5, and between sets both limits.",
        },
        {
            label: "Allow: Decimal, between 1 and 50",
            why: "Decimal lets 2.5 through, and nobody orders half a box of folders.",
        },
        {
            label: "Allow: Text length, less than 3",
            why: "Text length counts characters, so 0 would pass and so would 99.",
        },
    ],
    answer: 0,
    explain:
        "Whole number between 1 and 50 refuses 0, 2.5 and 60. A rule only checks what's typed after it's set, so the entries already there stay as they are.",
    hints: [
        "Which rules let a fraction through?",
        "Whole number refuses fractions, and between gives the limits.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const test: GuidedStep = {
    format: "guided",
    title: "Find the entries the rule would refuse",
    task: "In `D2:D9`, show TRUE when the quantity is a whole number from 1 to 50 and FALSE when it isn't.",
    concept:
        "`AND` is TRUE only when every test inside it is. `C2=INT(C2)` is TRUE for whole numbers, since `INT` drops anything after the decimal point.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9"],
    hints: [
        "There are three tests: at least 1, at most 50 and a whole number.",
        "`=AND(C2>=1,C2<=50,C2=INT(C2))`, then fill down.",
        "`=AND(C2>=1,C2<=50,C2=INT(C2))` in `D2`, then select `D2:D9` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D9",
            expect: { formula: "=AND(C2>=1,C2<=50,C2=INT(C2))" },
            formula: true,
            changes: [
                { set: { C3: 5 }, label: "the pens quantity changed to 5" },
                { set: { C8: 1.5 }, label: "the binder quantity changed to 1.5" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check all three tests: at least 1, at most 50 and a whole number.",
                },
            },
        },
    ],
    pass: {
        lead: "Three entries break the rule: 0, 2.5 and 60.",
        detail: "In Excel, Data > Data Validation > Circle Invalid Data rings the same cells once the rule is set.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=AND(C2>=1,C2<=50,C2=INT(C2))" },
        { do: "select", range: "D2:D9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const paste: ChoiceStep = {
    format: "choice",
    title: "Pasting over a rule",
    cols: 1,
    task: "Size in column `B` has a list rule: Small, Medium or Large. Someone copies **Huge** from another sheet and pastes it into `B3`.",
    question: "What happens?",
    options: [
        {
            label: "Huge goes in, and the paste removes the rule from B3",
            why: "Pasting replaces the whole cell, including its validation.",
        },
        {
            label: "Excel refuses the paste with the rule's error message",
            why: "The error message only appears for typed entries.",
        },
        {
            label: "Huge goes in, and B3 shows a warning triangle",
            why: "The rule is gone from B3, so there's nothing left to warn about.",
        },
    ],
    answer: 0,
    explain:
        "A rule checks typing, not pasting. To keep the rule, paste with Paste Special > Values, which keeps the rule but still doesn't test what you pasted. Circle Invalid Data finds entries like this afterwards.",
    hints: [
        "A normal paste brings the whole cell across.",
        "Validation is part of the cell, like its format.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "data-validation",
    title: "Data validation",
    description: "Stop bad entries before they happen.",
    level: "starter",
    minutes: 6,
    icon: "shield-check",
    access: "pro",
    format: "guided",
    sheet: FORM,
    steps: [pick, test, paste],
});
