import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const TIMESHEET: SheetSpec = {
    rows: 4,
    cols: 5,
    cells: {
        A1: "Shift",
        B1: "Start",
        C1: "End",
        D1: "Length",
        E1: "Hours",
        A2: "Day",
        B2: "9:00",
        C2: "17:30",
        A3: "Night",
        B3: "22:00",
        C3: "6:00",
    },
    widths: { D: 110, E: 110 },
    locked: ["A1:E1", "A2:C3"],
    headers: ["A1:E1"],
    start: "D2",
};

const fraction: PredictStep = {
    format: "predict",
    title: "What a time is",
    task: "Excel stores a time as a fraction of a day: midnight is 0 and noon is 0.5. Read the formula before it runs.",
    sheet: {
        rows: 3,
        cols: 2,
        cells: { A1: "Shift", B1: "Start", A2: "Early" },
        widths: { A: 110, B: 110 },
        headers: ["A1:B1"],
        locked: ["A1:B1", "A2"],
        start: "B2",
    },
    question:
        "`B2` will hold `=TIME(6,0,0)`, which builds 6:00 AM, shown as a plain number. What does it show?",
    options: ["6", "0.25", "600", "0.06"],
    answer: 1,
    reveal: [["B2", "=TIME(6,0,0)"]],
    explain:
        "Six hours is a quarter of a day, so 6:00 AM is 0.25. One hour is 1/24 and one minute is 1/1440, which is why times can be added and subtracted like any other number.",
    solution: [{ do: "press", key: "2" }],
};

const hours: PredictStep = {
    format: "predict",
    title: "Hours from a length",
    task: "`D2` holds the day shift's length, `=C2-B2`, which is 8.5/24 of a day. Pay is worked out in hours.",
    sheet: { ...TIMESHEET, cells: { ...TIMESHEET.cells, D2: "=C2-B2" }, start: "E2" },
    question: "`E2` will hold `=D2*24`. What number does it show?",
    answer: 8.5,
    reveal: [["E2", "=D2*24"]],
    explain:
        "Multiplying a length by 24 turns days into hours: 8.5 hours, ready to multiply by an hourly rate. In Excel, check the cell is formatted as General or Number, or it may still show as a time.",
    solution: [{ do: "type", text: "8.5" }],
};

const overnight: PredictStep = {
    format: "predict",
    title: "A shift past midnight",
    task: "The night shift starts at 22:00 and ends at 6:00 the next morning.",
    sheet: "keep",
    start: "D3",
    question: "`D3` will hold `=C3-B3`. What does it come to?",
    options: ["8 hours", "A negative number", "16 hours", "#VALUE!"],
    answer: 1,
    reveal: [["D3", "=C3-B3"]],
    explain:
        "6:00 is a smaller fraction than 22:00, so the subtraction goes below zero. In a time format Excel shows a negative time as a row of #. The fix is on the next step.",
    solution: [{ do: "press", key: "2" }],
};

const mod: PredictStep = {
    format: "predict",
    title: "Wrap round midnight",
    task: "**MOD** returns the remainder after dividing. `MOD(x,1)` keeps only the part after the decimal point and turns a negative fraction into the matching positive one.",
    sheet: "keep",
    start: "E3",
    question: "`E3` will hold `=MOD(C3-B3,1)*24`. What number does it show?",
    answer: 8,
    reveal: [["E3", "=MOD(C3-B3,1)*24"]],
    explain:
        "`MOD(C3-B3,1)` adds a day when the end is earlier than the start, so the night shift comes to 8 hours. It gives the same answer as `C3-B3` for shifts that don't cross midnight, so one formula works for every row.",
    solution: [{ do: "type", text: "8" }],
};

export default defineExercise({
    slug: "times-and-durations",
    title: "Times and durations",
    description: "See times as fractions of a day, and turn shift lengths into hours.",
    level: "stretch",
    minutes: 5,
    icon: "timer",
    access: "pro",
    format: "predict",
    sheet: TIMESHEET,
    steps: [fraction, hours, overnight, mod],
});
