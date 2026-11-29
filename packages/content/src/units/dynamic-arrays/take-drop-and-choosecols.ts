import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const SHOPS: Readonly<Record<string, CellInput>> = {
    A1: "Shop",
    B1: "City",
    C1: "Manager",
    D1: "Revenue",
    A2: "Bloom",
    B2: "Leeds",
    C2: "Ruth",
    D2: 48200,
    A3: "Copper Pot",
    B3: "York",
    C3: "Sam",
    D3: 61500,
    A4: "Driftwood",
    B4: "Hull",
    C4: "Omar",
    D4: 39750,
    A5: "Fennel",
    B5: "Leeds",
    C5: "Jade",
    D5: 72300,
    A6: "Granary",
    B6: "York",
    C6: "Luis",
    D6: 55900,
    A7: "Hollow Oak",
    B7: "Hull",
    C7: "Nina",
    D7: 44100,
    A8: "Ivy Lane",
    B8: "Leeds",
    C8: "Pete",
    D8: 67800,
    A9: "Juniper",
    B9: "York",
    C9: "Asha",
    D9: 51250,
};

const sheet = (
    cells: Readonly<Record<string, CellInput>>,
    money: readonly string[],
): SheetSpec => ({
    rows: 11,
    cols: 10,
    cells: { ...SHOPS, ...cells },
    formats: formatCells(["D", ...money], rowsFrom(2, 10), cur),
    widths: { A: 100, F: 100, G: 90, H: 90, I: 100 },
    headers: ["A1:D1", "F1:I1"],
    locked: ["A1:D9", "F1:I1"],
    start: "F2",
});

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const top: ChallengeStep = {
    format: "challenge",
    title: "The top three",
    task: "In `F2`, list the three shops with the highest revenue, all four columns, highest first.",
    concept:
        "TAKE keeps rows from the start of an array, or from the end with a negative number. Sort first, then take: `=TAKE(SORT(A2:D9,4,-1),3)`.",
    sheet: sheet({ F1: "Shop", G1: "City", H1: "Manager", I1: "Revenue" }, ["I"]),
    cells: ["F2"],
    hints: [
        "Sort the table by revenue, highest first, then keep the first rows.",
        "`SORT(A2:D9,4,-1)` sorts it. TAKE keeps the rows you ask for.",
        "`=TAKE(SORT(A2:D9,4,-1),3)` in `F2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:I4",
            expect: spilled("=TAKE(SORT($A$2:$D$9,4,-1),3)", 3, 4),
            formula: true,
            changes: [
                {
                    set: { D4: 80000 },
                    label: "Driftwood's revenue rose to $80,000.00",
                    tip: "Picking the rows by hand only works for today's figures. Sort the table, then take the top rows.",
                },
            ],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Sort by revenue, highest first, then keep three rows.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: ["=TAKE(SORT(A2:D9,4,-1),3)", "=TAKE(SORTBY(A2:D9,D2:D9,-1),3)"],
    solution: [{ do: "enter", cell: "F2", text: "=TAKE(SORT(A2:D9,4,-1),3)" }],
};

const rest: ChallengeStep = {
    format: "challenge",
    title: "Everyone but the leader",
    task: "In `F2`, list every shop except the one with the highest revenue, highest first.",
    concept:
        "DROP is the opposite of TAKE: it removes rows from the start, or from the end with a negative number. `=DROP(SORT(A2:D9,4,-1),1)` sorts, then drops the first row.",
    sheet: sheet({ F1: "Shop", G1: "City", H1: "Manager", I1: "Revenue" }, ["I"]),
    cells: ["F2"],
    hints: [
        "Sort the table by revenue first.",
        "DROP removes rows. You want to lose one from the top.",
        "`=DROP(SORT(A2:D9,4,-1),1)` in `F2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:I8",
            expect: spilled("=DROP(SORT($A$2:$D$9,4,-1),1)", 7, 4),
            formula: true,
            changes: [
                {
                    set: { D2: 90000 },
                    label: "Bloom's revenue rose to $90,000.00",
                    tip: "Sort the table and drop the top row, so the list follows the figures.",
                },
            ],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Sort by revenue, highest first, then drop one row.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: ["=DROP(SORT(A2:D9,4,-1),1)", "=TAKE(SORT(A2:D9,4,-1),-7)"],
    solution: [{ do: "enter", cell: "F2", text: "=DROP(SORT(A2:D9,4,-1),1)" }],
};

const pick: ChallengeStep = {
    format: "challenge",
    title: "Only the columns you need",
    task: "In `F2`, list each shop's manager and revenue, in that order, for every shop.",
    concept:
        "CHOOSECOLS returns the columns you name by number, in any order: `=CHOOSECOLS(A2:D9,3,4)`. CHOOSEROWS does the same for rows.",
    sheet: sheet({ F1: "Manager", G1: "Revenue" }, ["G"]),
    cells: ["F2"],
    hints: [
        "Manager is column 3 of the table and Revenue is column 4.",
        "CHOOSECOLS takes the range, then the column numbers.",
        "`=CHOOSECOLS(A2:D9,3,4)` in `F2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:G9",
            expect: spilled("=CHOOSECOLS($A$2:$D$9,3,4)", 8, 2),
            formula: true,
            changes: [
                {
                    set: { C5: "Kai", D7: 47000 },
                    label: "Fennel's manager is now Kai and Hollow Oak took $47,000.00",
                },
            ],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Return the Manager column, then Revenue.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: ["=CHOOSECOLS(A2:D9,3,4)", "=HSTACK(C2:C9,D2:D9)", "=C2:D9"],
    solution: [{ do: "enter", cell: "F2", text: "=CHOOSECOLS(A2:D9,3,4)" }],
};

const leeds: ChallengeStep = {
    format: "challenge",
    title: "Put them together",
    task: "In `F2`, list the shop name and revenue of the two highest-earning shops in Leeds, highest first.",
    concept:
        "These functions nest. Filter to Leeds, sort, take two rows, then choose the columns. Work from the inside out.",
    sheet: sheet({ F1: "Shop", G1: "Revenue" }, ["G"]),
    cells: ["F2"],
    hints: [
        'Start with `FILTER(A2:D9,B2:B9="Leeds")`.',
        "Sort that by column 4, take 2 rows, then choose columns 1 and 4.",
        '`=CHOOSECOLS(TAKE(SORT(FILTER(A2:D9,B2:B9="Leeds"),4,-1),2),1,4)` in `F2`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:G3",
            expect: spilled(
                '=CHOOSECOLS(TAKE(SORT(FILTER($A$2:$D$9,$B$2:$B$9="Leeds"),4,-1),2),1,4)',
                2,
                2,
            ),
            formula: true,
            changes: [
                { set: { D2: 70000 }, label: "Bloom's revenue rose to $70,000.00" },
                {
                    set: { B6: "Leeds", D6: 75000 },
                    label: "Granary moved to Leeds and took $75,000.00",
                },
            ],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Keep Leeds, sort by revenue, take two rows, then pick the columns.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: [
        '=CHOOSECOLS(TAKE(SORT(FILTER(A2:D9,B2:B9="Leeds"),4,-1),2),1,4)',
        '=TAKE(SORT(FILTER(CHOOSECOLS(A2:D9,1,4),B2:B9="Leeds"),2,-1),2)',
    ],
    solution: [
        {
            do: "enter",
            cell: "F2",
            text: '=CHOOSECOLS(TAKE(SORT(FILTER(A2:D9,B2:B9="Leeds"),4,-1),2),1,4)',
        },
    ],
};

export default defineExercise({
    slug: "take-drop-and-choosecols",
    title: "TAKE, DROP and CHOOSECOLS",
    description: "Keep the rows and columns you want from any array.",
    level: "core",
    minutes: 8,
    icon: "columns-2",
    access: "pro",
    format: "challenge",
    steps: [top, rest, pick, leeds],
});
