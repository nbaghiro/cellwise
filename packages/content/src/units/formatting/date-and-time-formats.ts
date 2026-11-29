import type { SheetSpec } from "@cellwise/exercises";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const DAY_CODE = "ddd d mmm";

const dayCode: PredictStep = {
    format: "predict",
    title: "Read a date code",
    task: `\`B2\` holds the date 1 Jan 2025. \`C2\` will show it through the custom format \`${DAY_CODE}\`.`,
    concept:
        "In a date code, `d` is the day, `ddd` the short weekday and `dddd` the full one. `m` is the month as a number, `mmm` its short name and `mmmm` the full name. `yy` and `yyyy` are the year.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Event", B1: "Date", C1: `'${DAY_CODE}`, A2: "Launch", B2: 45658 },
        formats: { B2: date },
        widths: { A: 100, B: 110, C: 130 },
        headers: ["A1:C1"],
        start: "C2",
    },
    question: "What does `C2` show?",
    options: ["Wed 1 Jan", "1 Wed Jan", "Wednesday 1 January", "01 Jan"],
    answer: 0,
    reveal: [["C2", `=TEXT(B2,"${DAY_CODE}")`]],
    explain:
        "`ddd` gives the short weekday, `d` the day without a leading zero and `mmm` the short month. The cell still holds the same date.",
    solution: [{ do: "press", key: "1" }],
};

const ROTA: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Shift",
        B1: "Date",
        C1: "Day",
        A2: "Early",
        B2: 45663,
        A3: "Late",
        B3: 45664,
        A4: "Early",
        B4: 45665,
        A5: "Late",
        B5: 45666,
        A6: "Early",
        B6: 45667,
    },
    formats: Object.fromEntries(["B2", "B3", "B4", "B5", "B6"].map((a) => [a, date])),
    widths: { B: 110 },
    locked: ["A1:C1", "A2:B6"],
    headers: ["A1:C1"],
    start: "C2",
};

const weekdays: GuidedStep = {
    format: "guided",
    title: "Weekdays for a rota",
    task: "In `C2:C6`, show each date's short weekday, such as **Mon**. Use TEXT with a date code so the day follows the date.",
    concept:
        'TEXT applies a format code inside a formula and returns text: `=TEXT(B2,"dddd")` gives Monday.',
    sheet: ROTA,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    keys: [["Fill down", "[[fillDown]]"]],
    hints: [
        "The short weekday code is three d's.",
        'Type `=TEXT(B2,"ddd")` in `C2`, then fill it down to `C6`.',
        '`=TEXT(B2,"ddd")` in `C2`, then select `C2:C6` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: '=TEXT(B2,"ddd")' },
            formula: true,
            changes: [{ set: { B2: 45668 }, label: "the first shift moved to Saturday" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show the short weekday, {expected}. Three d's give the short name.",
                },
            },
        },
        {
            kind: "formula",
            cells: "C2:C6",
            functions: ["TEXT"],
            messages: {
                function: {
                    lead: "{cell} doesn't use TEXT.",
                    detail: "Write the weekday with TEXT and a date code.",
                },
            },
        },
    ],
    pass: {
        lead: "Mon to Fri.",
        detail: "Change a date and its day changes with it.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=TEXT(B2,"ddd")' },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

/** Five shifts of 7:30. Times are fractions of a day, so 7:30 is 0.3125. */
const HOURS: SheetSpec = {
    rows: 8,
    cols: 4,
    cells: {
        A1: "Day",
        B1: "Stored",
        C1: "'h:mm",
        D1: "'[h]:mm",
        A2: "Mon",
        A3: "Tue",
        A4: "Wed",
        A5: "Thu",
        A6: "Fri",
        A7: "Week",
        B7: "=SUM(B2:B6)",
        ...Object.fromEntries(
            [2, 3, 4, 5, 6].flatMap((r): [string, number | string][] => [
                [`B${String(r)}`, 0.3125],
                [`C${String(r)}`, `=TEXT(B${String(r)},"h:mm")`],
            ]),
        ),
    },
    formats: { A7: { bold: true } },
    widths: { B: 90, C: 90, D: 90 },
    headers: ["A1:D1"],
    start: "C7",
};

const clockHours: PredictStep = {
    format: "predict",
    title: "Total hours in h:mm",
    task: "Each shift is 7:30, which Excel stores as 0.3125 of a day. `B7` adds the five shifts.",
    sheet: HOURS,
    question: "`C7` will show the week's total in `h:mm`. What does it show?",
    options: ["37:30", "13:30", "1:30", "7:30"],
    answer: 1,
    reveal: [["C7", '=TEXT(B7,"h:mm")']],
    explain:
        "37 hours 30 minutes is one day and 13:30. `h` shows the time of day, so it starts again at 0 after 24 hours.",
    solution: [{ do: "press", key: "2" }],
};

const elapsedHours: PredictStep = {
    format: "predict",
    title: "Total hours in [h]:mm",
    task: "Same total, now through `[h]:mm`. Square brackets round the hours make them elapsed time.",
    sheet: "keep",
    start: "D7",
    question: "What does `D7` show?",
    options: ["13:30", "1:13:30", "37:30", "1.5625"],
    answer: 2,
    reveal: [["D7", '=TEXT(B7,"[h]:mm")']],
    explain:
        "`[h]` counts every hour instead of starting again at 24, so the week reads 37:30. Use it for timesheets and any total of durations.",
    solution: [{ do: "press", key: "3" }],
};

const showHours: FormatStep = {
    format: "format",
    title: "Format the total",
    task: "`B7` adds the five shifts. Give it the format `[h]:mm`, so it reads as hours worked.",
    sheet: "keep",
    compare: "B7",
    target: { B7: { code: "[h]:mm" } },
    keys: [["Custom format", "Home, Custom format"]],
    hints: [
        "Select `B7`, then choose Custom format on the Home tab.",
        "Type `[h]:mm` in the Type box and choose OK.",
    ],
    checks: [{ kind: "format", cells: "B7", code: "[h]:mm" }],
    pass: { lead: "37:30, the whole week." },
    solution: [
        { do: "select", range: "B7" },
        { do: "click", testid: "ribbon-action", attr: "data-value", value: "fmtcode" },
        { do: "click", testid: "format-code-input" },
        { do: "type", text: "[h]:mm" },
        { do: "click", testid: "format-code-ok" },
    ],
};

export default defineExercise({
    slug: "date-and-time-formats",
    title: "Date and time formats",
    description: "Date codes, weekday names and hours past 24.",
    level: "starter",
    minutes: 6,
    icon: "calendar-clock",
    access: "free",
    format: "predict",
    steps: [dayCode, weekdays, clockHours, elapsedHours, showHours],
});
