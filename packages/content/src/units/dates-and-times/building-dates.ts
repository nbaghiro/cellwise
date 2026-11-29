import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);

const EVENTS: SheetSpec = {
    rows: 6,
    cols: 5,
    cells: {
        A1: "Event",
        B1: "Year",
        C1: "Month",
        D1: "Day",
        E1: "Date",
        A2: "Spring fair",
        B2: 2026,
        C2: 4,
        D2: 18,
        A3: "Board meeting",
        B3: 2026,
        C3: 6,
        D3: 3,
        A4: "Summer close",
        B4: 2026,
        C4: 8,
        D4: 31,
        A5: "Year-end party",
        B5: 2026,
        C5: 12,
        D5: 11,
    },
    formats: Object.fromEntries([2, 3, 4, 5].map((r) => [`E${R(r)}`, date])),
    widths: { A: 130, E: 110 },
    locked: ["A1:E1", "A2:D5"],
    headers: ["A1:E1"],
    start: "E2",
};

const build: GuidedStep = {
    format: "guided",
    title: "Put a date together",
    task: "In `E2`, turn the year, month and day into a real date. Fill it down to `E5`.",
    concept:
        "`=DATE(B2,C2,D2)` takes a year, a month and a day and returns a date Excel can sort, add to and compare.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    hints: [
        "DATE takes three arguments: year, month, day, in that order.",
        "Point DATE at `B2`, `C2` and `D2`, then fill down.",
        "`=DATE(B2,C2,D2)` in `E2`, then select `E2:E5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: "=DATE(B2,C2,D2)" },
            formula: true,
            changes: [{ set: { C3: 7 }, label: "the board meeting moved to July" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the order: year, then month, then day.",
                },
            },
        },
    ],
    pass: {
        lead: "Four real dates.",
        detail: "Change a month in column C and the date follows it.",
    },
    solution: [
        { do: "enter", cell: "E2", text: "=DATE(B2,C2,D2)" },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const INVOICES: SheetSpec = {
    rows: 6,
    cols: 4,
    cells: {
        A1: "Invoice date",
        B1: "Year",
        C1: "Month",
        D1: "Day",
        A2: "2026-01-14",
        A3: "2026-03-02",
        A4: "2026-07-27",
        A5: "2026-10-09",
    },
    formats: Object.fromEntries([2, 3, 4, 5].map((r) => [`A${R(r)}`, date])),
    widths: { A: 120 },
    locked: ["A1:D1", "A2:A5"],
    headers: ["A1:D1"],
    start: "B2",
};

const apart: GuidedStep = {
    format: "guided",
    title: "Take a date apart",
    task: "In `B2:D2`, pull the year, month and day out of the invoice date in `A2`. Fill all three down to row 5.",
    concept:
        "**YEAR**, **MONTH** and **DAY** each read one part of a date: `=MONTH(A2)` gives 1 for any date in January.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: INVOICES,
    start: "B2",
    cells: ["B2", "C2", "D2", "B5", "C5", "D5"],
    hints: [
        "Each column uses a different function on the same cell.",
        "`=YEAR(A2)` in `B2`, `=MONTH(A2)` in `C2`, `=DAY(A2)` in `D2`.",
        "Write those three, then select `B2:D5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: "=YEAR(A2)" },
            formula: true,
            changes: [{ set: { A3: "2027-03-02" }, label: "the second invoice moved to 2027" }],
        },
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=MONTH(A2)" },
            formula: true,
            changes: [{ set: { A4: "2026-08-27" }, label: "the third invoice moved to August" }],
        },
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: "=DAY(A2)" },
            formula: true,
            changes: [{ set: { A5: "2026-10-30" }, label: "the last invoice moved to 30 October" }],
        },
    ],
    pass: {
        lead: "Every invoice split into year, month and day.",
        detail: "These columns are handy for grouping, such as totals by month.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "=YEAR(A2)" },
        { do: "enter", cell: "C2", text: "=MONTH(A2)" },
        { do: "enter", cell: "D2", text: "=DAY(A2)" },
        { do: "select", range: "B2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const rollover: PredictStep = {
    format: "predict",
    title: "Month 13",
    task: "DATE doesn't stop at 12 months or 31 days. Read the formula before it runs.",
    sheet: {
        rows: 3,
        cols: 4,
        cells: { A1: "Year", B1: "Month", C1: "Day", A2: 2026, B2: 13, C2: 1, D1: "Date" },
        formats: { D2: date },
        widths: { D: 120 },
        headers: ["A1:D1"],
        start: "D2",
    },
    question: "`D2` will hold `=DATE(A2,B2,C2)`, with 13 as the month. What does it show?",
    options: ["1 Jan 2027", "#NUM!", "13 Jan 2026", "1 Dec 2026"],
    answer: 0,
    reveal: [["D2", "=DATE(A2,B2,C2)"]],
    explain:
        "Month 13 rolls over into January of the next year. Days roll over the same way, so `=DATE(2026,1,32)` is 1 Feb 2026. That makes DATE useful for date maths, such as `=DATE(YEAR(A2),MONTH(A2)+1,1)` for the first of next month.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "building-dates",
    title: "Building dates",
    description: "Put dates together with DATE and take them apart with YEAR, MONTH and DAY.",
    level: "starter",
    minutes: 5,
    icon: "calendar-days",
    access: "free",
    format: "guided",
    sheet: EVENTS,
    steps: [build, apart, rollover],
});
