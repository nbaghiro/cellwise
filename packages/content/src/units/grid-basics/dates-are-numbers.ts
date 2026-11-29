import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;

const DELIVERY: SheetSpec = {
    rows: 6,
    cols: 3,
    cells: {
        A1: "Step",
        B1: "Date",
        C1: "As a number",
        A2: "Ordered",
        B2: "2026-03-02",
        A3: "Delivered",
        B3: "2026-03-09",
        A4: "Days to deliver",
        A5: "Invoice due",
    },
    formats: { B2: date, B3: date, B5: date },
    widths: { A: 130, B: 110, C: 110 },
    locked: ["A1:C1", "A2:B3", "A4:A5"],
    headers: ["A1:C1"],
    start: "B4",
};

const between: PredictStep = {
    format: "predict",
    title: "Subtract two dates",
    task: "The order went out on 2 March and arrived on 9 March. `B4` will subtract one date from the other.",
    start: "B4",
    question: "What does `=B3-B2` return?",
    options: ["7", "7 Jan 1900", "#VALUE!", "9 Mar 2026"],
    answer: 0,
    reveal: [["B4", "=B3-B2"]],
    explain:
        "Excel stores every date as a whole number of days, so subtracting one date from another gives the days between them: 7.",
    solution: [{ do: "press", key: "1" }],
};

const serial: PredictStep = {
    format: "predict",
    title: "The number behind a date",
    task: "`C2` will show the value in `B2` without the date format.",
    sheet: "keep",
    start: "C2",
    question: "`B2` shows 2 Mar 2026. What number does `C2` show? Type it.",
    answer: 46083,
    reveal: [["C2", "=B2"]],
    explain:
        "2 March 2026 is day 46,083, counting 1 January 1900 as day 1. The date format only changes how the number looks, which is why you can add days to a date or subtract one date from another.",
    solution: [{ do: "type", text: "46083" }],
};

const add: GuidedStep = {
    format: "guided",
    title: "Add days to a date",
    task: "The invoice is due 30 days after delivery. In `B5`, work it out from the delivery date in `B3`.",
    concept:
        "Adding a number to a date moves it forward by that many days. `B5` already has the date format, so the result shows as a date.",
    sheet: "keep",
    start: "B5",
    cells: ["B5"],
    hints: [
        "Start from the delivery date and add the number of days.",
        "Type `=B3+` and the number of days.",
        "`=B3+30` in `B5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B5",
            expect: { formula: "=B3+30" },
            formula: true,
            changes: [{ set: { B3: "2026-03-16" }, label: "the delivery date changed to 16 Mar" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Add 30 to the delivery date in `B3`, not the order date.",
                },
            },
        },
    ],
    pass: {
        lead: "Due on 8 Apr 2026.",
        detail: "Change the delivery date and the due date follows.",
    },
    solution: [{ do: "enter", cell: "B5", text: "=B3+30" }],
};

const typed: PredictStep = {
    format: "predict",
    title: "Which one is text?",
    task: "Four people typed the same date in four ways, listed in the options. Column A shows what Excel made of each, and column B will check whether it's a number.",
    sheet: {
        rows: 6,
        cols: 2,
        cells: {
            A1: "Entry",
            B1: "A real date?",
            A2: "3/9/2026",
            A3: "9 Mar 2026",
            A4: "9.3.2026",
            A5: "2026-03-09",
        },
        widths: { A: 130, B: 120 },
        locked: ["A1:B5"],
        headers: ["A1:B1"],
        start: "A2",
    },
    question: "Which entry did Excel keep as text, so it can't be used in date sums?",
    options: ["3/9/2026", "9 Mar 2026", "9.3.2026", "2026-03-09"],
    answer: 2,
    reveal: [
        ["B2", "=ISNUMBER(A2)"],
        ["B3", "=ISNUMBER(A3)"],
        ["B4", "=ISNUMBER(A4)"],
        ["B5", "=ISNUMBER(A5)"],
    ],
    explain:
        "With US settings, dots don't separate the parts of a date, so `9.3.2026` stays as text. Text sits on the left of the cell and numbers on the right, which is a quick way to spot it.",
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "dates-are-numbers",
    title: "Dates are numbers",
    description: "Why a date can be added to and subtracted from.",
    level: "starter",
    minutes: 5,
    icon: "calendar-days",
    access: "free",
    format: "predict",
    sheet: DELIVERY,
    steps: [between, serial, add, typed],
});
