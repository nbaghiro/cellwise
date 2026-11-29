import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const DICE: SheetSpec = {
    rows: 12,
    cols: 5,
    cells: {
        A1: "Roll",
        D1: "Rolls",
        E1: "=IFERROR(ROWS(A2#),0)",
        D2: "Lowest",
        E2: '=IFERROR(MIN(A2#),"")',
        D3: "Highest",
        E3: '=IFERROR(MAX(A2#),"")',
        D4: "Whole numbers",
        E4: "=IFERROR(SUMPRODUCT(--(A2#=INT(A2#))),0)",
        D5: "1 to 6",
        E5: "=IFERROR(AND(MIN(A2#)>=1,MAX(A2#)<=6),FALSE)",
    },
    widths: { D: 120 },
    headers: ["A1", "D1:D5"],
    locked: ["A1", "D1:E5"],
    start: "A2",
};

const rolls: GuidedStep = {
    format: "guided",
    title: "Ten dice rolls",
    task: "In `A2`, roll a die ten times: ten whole numbers from 1 to 6. The cells in column E check the rolls.",
    concept:
        "RANDARRAY takes rows, columns, the lowest and highest values, and TRUE for whole numbers: `=RANDARRAY(10,1,1,6,TRUE)`.",
    start: "A2",
    cells: ["A2", "E1", "E4", "E5"],
    hints: [
        "You need 10 rows and 1 column.",
        "The lowest is 1, the highest 6, and TRUE asks for whole numbers.",
        "`=RANDARRAY(10,1,1,6,TRUE)` in `A2`.",
    ],
    checks: [
        { kind: "formula", cells: "A2", functions: ["RANDARRAY"] },
        {
            kind: "value",
            cells: "E1",
            expect: 10,
            messages: {
                wrong: {
                    lead: "There are {value} rolls.",
                    detail: "Ask RANDARRAY for 10 rows and 1 column.",
                },
            },
        },
        {
            kind: "value",
            cells: "E4",
            expect: 10,
            messages: {
                wrong: {
                    lead: "Some rolls have decimals.",
                    detail: "Add TRUE as the last argument for whole numbers.",
                },
            },
        },
        {
            kind: "value",
            cells: "E5",
            expect: true,
            messages: {
                wrong: {
                    lead: "Some rolls fall outside 1 to 6.",
                    detail: "The third and fourth arguments are the lowest and highest values.",
                },
            },
        },
    ],
    pass: { lead: "Ten rolls, each from 1 to 6." },
    solution: [{ do: "enter", cell: "A2", text: "=RANDARRAY(10,1,1,6,TRUE)" }],
};

const recalc: PredictStep = {
    format: "predict",
    title: "When do the rolls change?",
    task: "The rolls are in `A2#`. Now you type a number into an empty cell somewhere else in the workbook.",
    sheet: "keep",
    question: "What happens to the ten rolls?",
    options: [
        "They stay as they are",
        "They all roll again",
        "Only the last roll changes",
        "They show #SPILL!",
    ],
    answer: 1,
    explain:
        "RANDARRAY works out new numbers whenever the workbook recalculates, and any edit recalculates it. To keep one set, copy the rolls and paste them as values.",
    solution: [{ do: "press", key: "2" }],
};

const DRAW: SheetSpec = {
    rows: 10,
    cols: 6,
    cells: {
        A1: "Entrant",
        A2: "Noor",
        A3: "Felix",
        A4: "Mei",
        A5: "Jonas",
        A6: "Ama",
        A7: "Rafael",
        A8: "Ines",
        A9: "Theo",
        C1: "Draw order",
        E1: "In the draw",
        F1: "=IFERROR(ROWS(C2#),0)",
        E2: "Everyone once",
        F2: "=IFERROR(SUMPRODUCT(--ISNUMBER(MATCH(A2:A9,C2#,0))),0)",
    },
    widths: { C: 100, E: 110 },
    headers: ["A1", "C1", "E1:E2"],
    locked: ["A1:A9", "C1", "E1:F2"],
    start: "C2",
};

const shuffle: GuidedStep = {
    format: "guided",
    title: "Shuffle a list",
    task: "In `C2`, put the eight entrants in a random order for a prize draw.",
    concept:
        "Sort the names by a column of random numbers: `=SORTBY(A2:A9,RANDARRAY(8))`. Each name gets a random number, and the order follows it.",
    sheet: DRAW,
    start: "C2",
    cells: ["C2", "F1", "F2"],
    hints: [
        "SORTBY can sort by an array a formula makes.",
        "`RANDARRAY(8)` makes eight random numbers, one for each name.",
        "`=SORTBY(A2:A9,RANDARRAY(8))` in `C2`.",
    ],
    checks: [
        { kind: "formula", cells: "C2", functions: ["SORTBY", "RANDARRAY"] },
        {
            kind: "value",
            cells: "F1",
            expect: 8,
            messages: {
                wrong: {
                    lead: "The draw has {value} names.",
                    detail: "Sort all eight names in `A2:A9`.",
                },
            },
        },
        {
            kind: "value",
            cells: "F2",
            expect: 8,
            messages: {
                wrong: {
                    lead: "Some entrants are missing from the draw.",
                    detail: "Sort the names themselves, so each one appears once.",
                },
            },
        },
    ],
    pass: { lead: "Everyone's in, in a random order." },
    solution: [{ do: "enter", cell: "C2", text: "=SORTBY(A2:A9,RANDARRAY(8))" }],
};

export default defineExercise({
    slug: "randarray",
    title: "RANDARRAY",
    description: "Random numbers for samples, test data and draws.",
    level: "core",
    minutes: 5,
    icon: "sparkles",
    access: "pro",
    format: "guided",
    sheet: DICE,
    steps: [rolls, recalc, shuffle],
});
