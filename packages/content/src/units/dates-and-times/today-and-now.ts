import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;

const CLOCK: SheetSpec = {
    rows: 5,
    cols: 3,
    cells: {
        A1: "What",
        B1: "Value",
        A2: "Today",
        A3: "Time of day",
        A4: "Invoice date",
        B4: "2026-10-01",
        A5: "Days since invoice",
    },
    formats: { B2: date, B4: date },
    widths: { A: 150, B: 130 },
    locked: ["A1:B1", "A2:A5", "B4"],
    headers: ["A1:B1"],
    start: "B2",
};

const today: PredictStep = {
    format: "predict",
    title: "A date that moves",
    task: "TODAY takes no arguments and returns the current date. Read the formula before it runs.",
    question:
        "`B2` will hold `=TODAY()`. You open this workbook again next Monday. What does it show then?",
    options: [
        "The date you typed the formula",
        "Next Monday's date",
        "The date the file was last saved",
        "#VALUE!",
    ],
    answer: 1,
    reveal: [["B2", "=TODAY()"]],
    explain:
        "TODAY works out the date again every time the sheet recalculates, so it always shows the day you're looking at it. To record a date that stays put, type it or press [[today]].",
    solution: [{ do: "press", key: "2" }],
};

const now: PredictStep = {
    format: "predict",
    title: "NOW less TODAY",
    task: "NOW returns the date and the time. A date is a whole number of days, and the time is the part after the decimal point.",
    sheet: "keep",
    start: "B3",
    question: "`B3` will hold `=NOW()-TODAY()`. What does it show?",
    options: [
        "0",
        "The time right now, as a fraction of a day",
        "Today's date",
        "The number of hours since midnight",
    ],
    answer: 1,
    reveal: [["B3", "=NOW()-TODAY()"]],
    explain:
        "Taking the date away leaves the time as a fraction of a day: 0.5 is noon and 0.75 is 6 PM. Multiply by 24 to get hours since midnight.",
    solution: [{ do: "press", key: "2" }],
};

const since: PredictStep = {
    format: "predict",
    title: "Days since a date",
    task: "Subtracting one date from another counts the days between them.",
    sheet: "keep",
    start: "B5",
    question: "`B5` will hold `=TODAY()-B4`. What does it show?",
    options: [
        "The number of days since 1 Oct 2026",
        "The number of months since 1 Oct 2026",
        "1 Oct 2026",
        "#VALUE!",
    ],
    answer: 0,
    reveal: [["B5", "=TODAY()-B4"]],
    explain:
        "The answer goes up by one each day, which makes it a quick way to age an invoice or a ticket. In Excel, if a result like this shows as a date in 1900, set the cell to General or Number.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "today-and-now",
    title: "TODAY and NOW",
    description: "Use the current date and time, and know when they change.",
    level: "starter",
    minutes: 4,
    icon: "refresh-cw",
    access: "pro",
    format: "predict",
    sheet: CLOCK,
    steps: [today, now, since],
});
