import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const NAMES: Readonly<Record<string, CellInput>> = {
    A1: "Sign-ups",
    A2: "Maya",
    A3: "Olu",
    A4: "Petra",
    A5: "Quinn",
    A6: "Rosa",
    A7: "Sami",
    C1: "Result",
};

const SIGNUPS: SheetSpec = {
    rows: 12,
    cols: 4,
    cells: NAMES,
    widths: { A: 100, C: 90 },
    headers: ["A1", "C1"],
    locked: ["A1:A12", "C1"],
    start: "C2",
};

const fixed: PredictStep = {
    format: "predict",
    title: "A range with room to grow",
    task: "The sign-up list has room for more names, so the formula reads down to row 100. Read it before it runs.",
    question: "`C2` will hold `=ROWS(A2:A100)`. What does it show?",
    options: ["6", "99", "100", "0"],
    answer: 1,
    reveal: [["C2", "=ROWS(A2:A100)"]],
    explain:
        "A fixed range covers every row in it, empty or not. A spill from `A2:A100`, such as a SORT, would return 99 rows, with a 0 for each empty cell.",
    solution: [{ do: "press", key: "2" }],
};

const trimmed: PredictStep = {
    format: "predict",
    title: "TRIMRANGE",
    task: "TRIMRANGE removes the empty rows and columns from the edges of a range. The middle stays as it is.",
    question: "What does `=ROWS(TRIMRANGE(A2:A100))` show?",
    options: ["6", "99", "7", "0"],
    answer: 0,
    explain:
        "TRIMRANGE drops the 93 empty rows below Sami, so 6 rows are left. Add a seventh name and it shows 7 without any edit.",
    solution: [{ do: "press", key: "1" }],
};

const dot: PredictStep = {
    format: "predict",
    title: "The trim reference",
    task: "A dot in a reference trims it the same way, without a function. Where the dot goes decides which end is trimmed.",
    question: "Which reference covers `A2:A100` without the empty rows at the end?",
    options: ["A2:A100", "A2:.A100", "A2.:A100", "A2#"],
    answer: 1,
    explain:
        "A dot after the colon trims the end, a dot before it trims the start, and `A2.:.A100` trims both. `A:.A` is all of column A without the empty rows below the data.",
    solution: [{ do: "press", key: "2" }],
};

const grows: PredictStep = {
    format: "predict",
    title: "A new name",
    task: "`C2` holds `=ROWS(A2:.A100)` and shows 6. A new sign-up, Tariq, goes in `A8`.",
    sheet: { ...SIGNUPS, cells: { ...NAMES, A8: "Tariq" } },
    question: "What does `C2` show now?",
    options: ["6", "7", "99", "#SPILL!"],
    answer: 1,
    explain:
        "The trim reference ends at the last name, so a name added in `A8` moves the end down a row. Spills that read `A2:.A100` grow the same way.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "trim-references",
    title: "Trim references",
    description: "Ranges that stop at the last row of data, with TRIMRANGE and A:.A.",
    level: "stretch",
    minutes: 5,
    icon: "square-dashed",
    access: "pro",
    format: "predict",
    sheet: SIGNUPS,
    steps: [fixed, trimmed, dot, grows],
});
