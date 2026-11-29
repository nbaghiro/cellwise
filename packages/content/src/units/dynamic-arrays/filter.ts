import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const SALES: Readonly<Record<string, CellInput>> = {
    A1: "Rep",
    B1: "Region",
    C1: "Amount",
    A2: "Ana",
    B2: "North",
    C2: 820,
    A3: "Ben",
    B3: "South",
    C3: 450,
    A4: "Chen",
    B4: "North",
    C4: 380,
    A5: "Dee",
    B5: "East",
    C5: 1240,
    A6: "Eli",
    B6: "North",
    C6: 615,
    A7: "Fay",
    B7: "West",
    C7: 290,
    A8: "Gus",
    B8: "South",
    C8: 935,
    A9: "Hana",
    B9: "East",
    C9: 505,
    A10: "Ivo",
    B10: "West",
    C10: 160,
    A11: "Jo",
    B11: "North",
    C11: 710,
};

const sheet = (cells: Readonly<Record<string, CellInput>>, start: string): SheetSpec => ({
    rows: 12,
    cols: 8,
    cells: { ...SALES, ...cells },
    formats: formatCells(["C", "G"], rowsFrom(2, 11), cur),
    widths: { E: 90, F: 90, G: 100 },
    headers: ["A1:C1", "E1:G1"],
    locked: ["A1:C11", "E1:G1"],
    start,
});

const RESULT = { E1: "Rep", F1: "Region", G1: "Amount" };

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const big: ChallengeStep = {
    format: "challenge",
    title: "Orders over $500",
    task: "In `E2`, list every row of the sales table where the amount is over $500, with all three columns.",
    concept:
        "FILTER takes the rows to return, then a test that's TRUE for each row to keep. It spills only the rows that pass.",
    sheet: sheet(RESULT, "E2"),
    cells: ["E2"],
    hints: [
        "You want whole rows from `A2:C11`, kept only where column C is over 500.",
        "FILTER's second argument is the test: `C2:C11>500`.",
        "`=FILTER(A2:C11,C2:C11>500)` in `E2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:G7",
            expect: spilled("=FILTER($A$2:$C$11,$C$2:$C$11>500)", 6, 3),
            formula: true,
            changes: [
                {
                    set: { C3: 650, C11: 300 },
                    label: "Ben's amount rose to $650.00 and Jo's fell to $300.00",
                    tip: "Picking the rows by hand only works for today's data. A test on column C follows the amounts.",
                },
                { set: { C5: 1500 }, label: "Dee's amount changed to $1,500.00" },
            ],
            messages: spillMessages(
                "E2",
                "It should be {expected}. Keep the rows where the amount is over 500.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: ["=FILTER(A2:C11,C2:C11>500)", '=FILTER(A2:C11,C2:C11>500,"None")'],
    solution: [{ do: "enter", cell: "E2", text: "=FILTER(A2:C11,C2:C11>500)" }],
};

const both: ChallengeStep = {
    format: "challenge",
    title: "North and over $500",
    task: "In `E2`, list the rows from the North region with an amount over $500.",
    concept:
        "Multiply two tests, each in brackets, to keep rows that pass both. Add them instead to keep rows that pass either.",
    sheet: sheet(RESULT, "E2"),
    cells: ["E2"],
    hints: [
        "Write one test for the region and one for the amount.",
        'Multiply the tests, each in brackets: `(B2:B11="North")*(C2:C11>500)`.',
        '`=FILTER(A2:C11,(B2:B11="North")*(C2:C11>500))` in `E2`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:G4",
            expect: spilled('=FILTER($A$2:$C$11,($B$2:$B$11="North")*($C$2:$C$11>500))', 3, 3),
            formula: true,
            changes: [
                {
                    set: { C4: 900, C6: 200 },
                    label: "Chen's amount rose to $900.00 and Eli's fell to $200.00",
                },
                {
                    set: { B2: "South", B8: "North" },
                    label: "Ana moved to South and Gus to North",
                },
            ],
            messages: spillMessages(
                "E2",
                "It should be {expected}. Keep rows that are North and over 500.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: [
        '=FILTER(A2:C11,(B2:B11="North")*(C2:C11>500))',
        '=FILTER(A2:C11,IF(B2:B11="North",C2:C11>500))',
    ],
    solution: [{ do: "enter", cell: "E2", text: '=FILTER(A2:C11,(B2:B11="North")*(C2:C11>500))' }],
};

const none: ChallengeStep = {
    format: "challenge",
    title: "When nothing matches",
    task: "In `E3`, list the reps for the region in `F1`. Show **No reps** when the region has none, as Central does now.",
    concept: "FILTER shows #CALC! when no row passes. Its third argument is what to show instead.",
    sheet: {
        rows: 12,
        cols: 6,
        cells: { ...SALES, E1: "Region", F1: "Central", E2: "Reps" },
        formats: formatCells(["C"], rowsFrom(2, 11), cur),
        widths: { E: 90, F: 90 },
        headers: ["A1:C1", "E1", "E2"],
        locked: ["A1:C11", "E1:E2"],
        start: "E3",
    },
    cells: ["E3"],
    hints: [
        "Filter the names in column A where column B matches `F1`.",
        'Add a third argument: `"No reps"`.',
        '`=FILTER(A2:A11,B2:B11=F1,"No reps")` in `E3`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "E3",
            expect: { formula: '=FILTER($A$2:$A$11,$B$2:$B$11=$F$1,"No reps")' },
            formula: true,
            changes: [
                {
                    set: { F1: "West" },
                    label: "the region in F1 changed to West",
                    tip: "Read the region from `F1` instead of typing it into the formula.",
                },
            ],
            messages: {
                error: {
                    lead: "`E3` shows {value}.",
                    detail: "Give FILTER a third argument to show when nothing matches.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=FILTER(A2:A11,B2:B11=F1,"No reps")',
        '=IFERROR(FILTER(A2:A11,B2:B11=F1),"No reps")',
    ],
    solution: [{ do: "enter", cell: "E3", text: '=FILTER(A2:A11,B2:B11=F1,"No reps")' }],
};

export default defineExercise({
    slug: "filter",
    title: "FILTER",
    description: "Return only the rows you need.",
    level: "starter",
    minutes: 7,
    icon: "filter",
    access: "pro",
    format: "challenge",
    steps: [big, both, none],
});
