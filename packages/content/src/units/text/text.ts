import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** An invoice line: an amount, a due date and an order number, with room for labels. */
const INVOICE: SheetSpec = {
    rows: 5,
    cols: 3,
    cells: {
        A1: "Field",
        B1: "Value",
        C1: "Label",
        A2: "Amount",
        B2: 1234.5,
        A3: "Due",
        B3: "2026-12-04",
        A4: "Order",
        B4: 7,
    },
    formats: { B2: { number: "currency" }, B3: { number: "date" } },
    widths: { A: 90, B: 110, C: 220 },
    locked: ["A1:C1", "A2:B4"],
    headers: ["A1:C1"],
    start: "C2",
};

const money: PredictStep = {
    format: "predict",
    title: "A format code in a formula",
    task: "`B2` holds 1234.5. Read the formula in `C2` before it runs.",
    start: "C2",
    question: 'What does `=TEXT(B2,"$#,##0.00")` return?',
    options: ["$1,234.50", "1234.5", "$1,234.5", "1,234.50"],
    answer: 0,
    reveal: [["C2", '=TEXT(B2,"$#,##0.00")']],
    explain:
        "**TEXT** turns a number into text in the format you give it. `#,##0` adds the thousands comma and `.00` always shows two decimals, so you get $1,234.50.",
    solution: [{ do: "press", key: "1" }],
};

const joined: PredictStep = {
    format: "predict",
    title: "A date in a sentence",
    task: "`B3` shows a date. Read the formula in `C3` before it runs.",
    start: "C3",
    question: 'What does `="Due "&B3` show?',
    options: ["Due 4 Dec 2026", "Due 46360", "Due Friday", "#VALUE!"],
    answer: 1,
    reveal: [["C3", '="Due "&B3']],
    explain:
        "A date is stored as a number, the days since 1900. The cell's format shows it as a date, but joining uses the stored number, so the format is lost.",
    solution: [{ do: "press", key: "2" }],
};

const weekday: PredictStep = {
    format: "predict",
    title: "The day of the week",
    task: "Read the formula in `C3` before it runs.",
    start: "C3",
    question: 'What does `=TEXT(B3,"dddd")` return?',
    options: ["4", "Fri", "Friday", "December"],
    answer: 2,
    reveal: [["C3", '=TEXT(B3,"dddd")']],
    explain:
        "`dddd` is the full day name and `ddd` the short one. `mmmm` and `mmm` do the same for the month, and `yyyy` gives the year.",
    solution: [{ do: "press", key: "3" }],
};

const label: GuidedStep = {
    format: "guided",
    title: "Write a due-date label",
    task: "In `C3`, write a label such as **Due Fri 4 Dec** that follows the date in `B3`.",
    concept:
        'Join the word to TEXT with the format you want. `"ddd d mmm"` gives the short day, the day of the month and the short month.',
    sheet: { ...INVOICE, cells: { ...INVOICE.cells, C2: '=TEXT(B2,"$#,##0.00")' } },
    start: "C3",
    cells: ["C3"],
    hints: [
        'Join `"Due "` to TEXT of `B3`.',
        'The format code is `"ddd d mmm"`.',
        '`="Due "&TEXT(B3,"ddd d mmm")` in `C3`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "C3",
            functions: ["TEXT"],
            messages: {
                function: {
                    lead: "`C3` doesn't use TEXT.",
                    detail: "Without it the date joins as a number. Wrap `B3` in TEXT.",
                },
            },
        },
        {
            kind: "value",
            cells: "C3",
            expect: { formula: '="Due "&TEXT(B3,"ddd d mmm")' },
            formula: true,
            changes: [{ set: { B3: "2026-12-11" }, label: "the due date changed to 11 December" }],
            messages: {
                wrong: {
                    lead: "`C3` shows {value}.",
                    detail: "It should read {expected}. Check the space after Due and the format code.",
                },
            },
        },
    ],
    pass: { lead: "Due Fri 4 Dec.", detail: "Change the date in `B3` and the label follows." },
    solution: [{ do: "enter", cell: "C3", text: '="Due "&TEXT(B3,"ddd d mmm")' }],
};

const padded: PredictStep = {
    format: "predict",
    title: "Leading zeros",
    task: "`B4` holds the order number 7. Read the formula in `C4` before it runs.",
    start: "C4",
    question: 'What does `="ORD-"&TEXT(B4,"0000")` return?',
    options: ["ORD-7", "ORD-0000", "ORD-0007", "ORD-7000"],
    answer: 2,
    reveal: [["C4", '="ORD-"&TEXT(B4,"0000")']],
    explain:
        "Each `0` in a format code is a digit that always shows, so 7 is padded to four digits. This is how you build codes such as ORD-0007 from plain numbers.",
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "text",
    title: "TEXT",
    description: "Format numbers and dates inside a formula.",
    level: "core",
    minutes: 6,
    icon: "hash",
    access: "pro",
    format: "predict",
    sheet: INVOICE,
    steps: [money, joined, weekday, label, padded],
});
