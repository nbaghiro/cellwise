import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { spilled, spillMessages } from "./spill";

const ROTA: SheetSpec = {
    rows: 14,
    cols: 8,
    cells: {
        A1: "Day",
        B1: "Morning",
        C1: "Afternoon",
        D1: "Evening",
        A2: "Mon",
        B2: "Ola",
        C2: "Ravi",
        D2: "Ola",
        A3: "Tue",
        B3: "Kim",
        C3: "Ravi",
        A4: "Wed",
        B4: "Ola",
        D4: "Bea",
        A5: "Thu",
        B5: "Kim",
        C5: "Bea",
        D5: "Ravi",
        A6: "Fri",
        B6: "Bea",
        C6: "Kim",
        F1: "Every shift",
        H1: "On the rota",
    },
    widths: { B: 90, C: 90, D: 90, F: 100, H: 100 },
    headers: ["A1:D1", "F1", "H1"],
    locked: ["A1:D6", "F1", "H1"],
    start: "F2",
};

const column: GuidedStep = {
    format: "guided",
    title: "One column from a grid",
    task: "In `F2`, turn the shifts in `B2:D6` into a single column, skipping the empty shifts.",
    concept:
        "TOCOL reads a grid row by row into one column. Its second argument, 1, skips blank cells: `=TOCOL(B2:D6,1)`.",
    start: "F2",
    cells: ["F2"],
    hints: [
        "TOCOL takes the grid, then what to ignore.",
        "1 ignores blanks.",
        "`=TOCOL(B2:D6,1)` in `F2`.",
    ],
    checks: [
        { kind: "formula", cells: "F2", functions: ["TOCOL"] },
        {
            kind: "value",
            cells: "F2:F13",
            expect: spilled("=TOCOL($B$2:$D$6,1)", 12),
            formula: true,
            changes: [
                {
                    set: { C4: "Kim", B6: "" },
                    label: "Kim took Wednesday afternoon and Friday morning was cancelled",
                },
            ],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Read the grid row by row and skip the blanks.",
            ),
        },
    ],
    pass: {
        lead: "Twelve shifts in one column.",
        detail: "Monday's three come first, then Tuesday's.",
    },
    solution: [{ do: "enter", cell: "F2", text: "=TOCOL(B2:D6,1)" }],
};

const who: GuidedStep = {
    format: "guided",
    title: "Who's on the rota",
    task: "In `H2`, list each person on the rota once, from A to Z.",
    concept:
        "Once the grid is a column, the list functions work on it: `=SORT(UNIQUE(TOCOL(B2:D6,1)))`.",
    sheet: "keep",
    start: "H2",
    cells: ["H2"],
    hints: [
        "Start from TOCOL, then remove repeats and sort.",
        "UNIQUE removes the repeats and SORT puts them in order. `F2#` already holds the column.",
        "`=SORT(UNIQUE(TOCOL(B2:D6,1)))` in `H2`.",
    ],
    checks: [
        { kind: "formula", cells: "H2", functions: ["UNIQUE"] },
        {
            kind: "value",
            cells: "H2:H5",
            expect: spilled("=SORT(UNIQUE(TOCOL($B$2:$D$6,1)))", 4),
            formula: true,
            changes: [
                { set: { B6: "Ada", C6: "Ada" }, label: "Ada replaced Bea and Kim on Friday" },
            ],
            messages: spillMessages("H2"),
        },
    ],
    pass: { lead: "Bea, Kim, Ola and Ravi." },
    solution: [{ do: "enter", cell: "H2", text: "=SORT(UNIQUE(TOCOL(B2:D6,1)))" }],
};

const TEAMS: SheetSpec = {
    rows: 14,
    cols: 6,
    cells: {
        A1: "Player",
        A2: "Abi",
        A3: "Ben",
        A4: "Cara",
        A5: "Dan",
        A6: "Esme",
        A7: "Finn",
        A8: "Gita",
        A9: "Hugo",
        A10: "Iris",
        A11: "Jack",
        A12: "Kira",
        A13: "Leo",
        C1: "Team",
        D1: "Players",
    },
    widths: { D: 80, E: 80, F: 80 },
    headers: ["A1", "C1:D1"],
    locked: ["A1:A13", "C1:D1"],
    start: "D2",
};

const wrap: GuidedStep = {
    format: "guided",
    title: "Teams of three",
    task: "Number the teams from 1 to 4 in `C2`. Then, in `D2`, deal the twelve players into rows of three, one row per team.",
    concept:
        "WRAPROWS is the opposite of TOCOL: it cuts a list into rows of a set length. `=WRAPROWS(A2:A13,3)` makes four rows of three.",
    sheet: TEAMS,
    start: "C2",
    cells: ["C2", "D2"],
    hints: [
        "`=SEQUENCE(4)` numbers the teams.",
        "WRAPROWS takes the list, then how many go in each row.",
        "`=SEQUENCE(4)` in `C2` and `=WRAPROWS(A2:A13,3)` in `D2`.",
    ],
    checks: [
        { kind: "value", cells: "C2:C5", expect: [1, 2, 3, 4], messages: spillMessages("C2") },
        { kind: "formula", cells: "C2", calculates: true },
        { kind: "formula", cells: "D2", functions: ["WRAPROWS"] },
        {
            kind: "value",
            cells: "D2:F5",
            expect: spilled("=WRAPROWS($A$2:$A$13,3)", 4, 3),
            formula: true,
            changes: [{ set: { A6: "Eve" }, label: "Esme swapped out for Eve" }],
            messages: spillMessages(
                "D2",
                "It should be {expected}. Three players to a row, in list order.",
            ),
        },
    ],
    pass: { lead: "Four teams of three.", detail: "Team 4 is Jack, Kira and Leo." },
    solution: [
        { do: "enter", cell: "C2", text: "=SEQUENCE(4)" },
        { do: "enter", cell: "D2", text: "=WRAPROWS(A2:A13,3)" },
    ],
};

export default defineExercise({
    slug: "tocol-and-wraprows",
    title: "TOCOL and WRAPROWS",
    description: "Turn a grid into a list, and a list back into a grid.",
    level: "core",
    minutes: 6,
    icon: "square-split-vertical",
    access: "pro",
    format: "guided",
    sheet: ROTA,
    steps: [column, who, wrap],
});
