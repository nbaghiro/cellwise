import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** Monthly sales by rep, with a lookup panel and a small summary to the right. */
const SALES: SheetSpec = {
    rows: 8,
    cols: 9,
    cells: {
        A1: "Rep",
        B1: "Jan",
        C1: "Feb",
        D1: "Mar",
        E1: "Apr",
        A2: "Ana",
        B2: 4200,
        C2: 3900,
        D2: 4650,
        E2: 5100,
        A3: "Ben",
        B3: 3100,
        C3: 3350,
        D3: 2980,
        E3: 3400,
        A4: "Chen",
        B4: 5250,
        C4: 4800,
        D4: 5600,
        E4: 5900,
        A5: "Dee",
        B5: 2750,
        C5: 3050,
        D5: 3300,
        E5: 3120,
        A6: "Eli",
        B6: 3900,
        C6: 4100,
        D6: 3800,
        E6: 4450,
        G1: "Rep",
        H1: "Chen",
        G2: "Month",
        H2: "Mar",
        G3: "Sales",
        H5: "Feb",
        I5: "Apr",
        G6: "Ana",
        G7: "Dee",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "D", "E"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [c + R(r), cur])),
        ),
        H3: cur,
        H6: cur,
        H7: cur,
        I6: cur,
        I7: cur,
    },
    widths: { G: 64, H: 92, I: 92 },
    headers: ["A1:E1", "A2:A6", "G1:G3", "H5:I5", "G6:G7"],
    locked: ["A1:E6", "G1:G3", "H5:I5", "G6:G7"],
    start: "H3",
};

const position: PredictStep = {
    format: "predict",
    title: "A row and a column",
    task: "INDEX can take a row number and a column number, and returns the cell where they cross.",
    question: "What does `=INDEX(B2:E6, 3, 2)` return? Type the number.",
    answer: 4800,
    answerFormat: cur,
    explain:
        "Row 3 of `B2:E6` is Chen and column 2 is Feb, so INDEX returns $4,800.00. Swap the two numbers for MATCHes and the row and column come from the labels.",
    solution: [{ do: "type", text: "4800" }],
};

const one: ChallengeStep = {
    format: "challenge",
    title: "Sales for a rep and a month",
    task: "In `H3`, show the sales for the rep in `H1` and the month in `H2`. Use any lookup you like.",
    sheet: "keep",
    start: "H3",
    checks: [
        {
            kind: "value",
            cells: "H3",
            expect: { formula: "=INDEX(B2:E6,MATCH(H1,A2:A6,0),MATCH(H2,B1:E1,0))" },
            formula: true,
            changes: [
                { set: { H1: "Eli", H2: "Jan" }, label: "the lookup changed to Eli in Jan" },
                {
                    set: { H2: "Apr" },
                    label: "the month changed to Apr",
                    tip: "The column has to come from `H2` too, not only the row from `H1`.",
                },
            ],
            messages: {
                typed: {
                    lead: "`H3` holds a typed value.",
                    detail: "Write a formula that reads `H1` and `H2`.",
                },
            },
        },
    ],
    cells: ["H3"],
    pass: {
        lead: "Solved, and it follows both labels.",
        detail: "Compare your formula with the other solutions below.",
    },
    hints: [
        "You need two positions: the rep's row and the month's column.",
        "MATCH finds each one: `MATCH(H1, A2:A6, 0)` for the row and `MATCH(H2, B1:E1, 0)` for the column.",
        "`=INDEX(B2:E6, MATCH(H1, A2:A6, 0), MATCH(H2, B1:E1, 0))`",
    ],
    solutions: [
        "=INDEX(B2:E6,MATCH(H1,A2:A6,0),MATCH(H2,B1:E1,0))",
        "=XLOOKUP(H1,A2:A6,XLOOKUP(H2,B1:E1,B2:E6))",
        "=VLOOKUP(H1,A2:E6,MATCH(H2,A1:E1,0),FALSE)",
    ],
    solution: [
        { do: "enter", cell: "H3", text: "=INDEX(B2:E6,MATCH(H1,A2:A6,0),MATCH(H2,B1:E1,0))" },
    ],
};

const grid: ChallengeStep = {
    format: "challenge",
    title: "Fill a small summary",
    task: "Fill `H6:I7` with the sales for each rep in column G and each month in row 5. Write one formula and fill it across and down.",
    concept:
        "The rep labels are in column G and the months in row 5. Lock the column on one and the row on the other: `$G6` and `H$5`.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill right", "[[fillRight]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "H6",
    checks: [
        {
            kind: "value",
            cells: "H6:I7",
            expect: { formula: "=INDEX($B$2:$E$6,MATCH($G6,$A$2:$A$6,0),MATCH(H$5,$B$1:$E$1,0))" },
            formula: true,
            changes: [
                { set: { G7: "Ben" }, label: "the second rep changed to Ben" },
                { set: { I5: "Jan" }, label: "the second month changed to Jan" },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "A label reference slid as you filled, so MATCH read the wrong cell. Use `$G6` for the rep and `H$5` for the month.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If only the first cell is right, check the $ signs: `$G6` for the rep and `H$5` for the month.",
                },
            },
        },
    ],
    cells: ["H6", "I6", "H7", "I7"],
    pass: {
        lead: "Four lookups from one formula.",
        detail: "Change a label in column G or row 5 and its row or column follows.",
    },
    hints: [
        "Write it in `H6` first, using the rep in `G6` and the month in `H5`.",
        "Lock the table ranges fully, and use `$G6` and `H$5` so each label stays on its own row or column.",
        "`=INDEX($B$2:$E$6, MATCH($G6, $A$2:$A$6, 0), MATCH(H$5, $B$1:$E$1, 0))` in `H6`, then fill right and down.",
    ],
    solutions: [
        "=INDEX($B$2:$E$6,MATCH($G6,$A$2:$A$6,0),MATCH(H$5,$B$1:$E$1,0))",
        "=XLOOKUP($G6,$A$2:$A$6,XLOOKUP(H$5,$B$1:$E$1,$B$2:$E$6))",
    ],
    solution: [
        {
            do: "enter",
            cell: "H6",
            text: "=INDEX($B$2:$E$6,MATCH($G6,$A$2:$A$6,0),MATCH(H$5,$B$1:$E$1,0))",
        },
        { do: "select", range: "H6:I6" },
        { do: "keys", shortcut: "fillRight" },
        { do: "select", range: "H6:I7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "two-way-lookups",
    title: "Two-way lookups",
    description: "Find a value by row and column.",
    level: "core",
    minutes: 7,
    icon: "grid-2x2",
    access: "pro",
    format: "challenge",
    sheet: SALES,
    steps: [position, one, grid],
});
