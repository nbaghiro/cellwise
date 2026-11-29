import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const date = { number: "date" } as const;

const TEAM: SheetSpec = {
    rows: 10,
    cols: 10,
    cells: {
        A1: "Name",
        B1: "Points",
        C1: "Joined",
        A2: "Priya",
        B2: 64,
        C2: 45310,
        A3: "Marco",
        B3: 81,
        C3: 44980,
        A4: "Lena",
        B4: 57,
        C4: 45702,
        A5: "Tom",
        B5: 92,
        C5: 45045,
        A6: "Aisha",
        B6: 73,
        C6: 45488,
        A7: "Kofi",
        B7: 49,
        C7: 44812,
        A8: "Sara",
        B8: 88,
        C8: 45601,
        A9: "Diego",
        B9: 70,
        C9: 45150,
        E1: "A to Z",
        G1: "Name",
        H1: "Points",
        J1: "Longest serving",
    },
    formats: formatCells(["C"], rowsFrom(2, 9), date),
    widths: { C: 100, E: 90, G: 90, J: 130 },
    headers: ["A1:C1", "E1", "G1:H1", "J1"],
    locked: ["A1:C9", "E1", "G1:H1", "J1"],
    start: "E2",
};

const az: GuidedStep = {
    format: "guided",
    title: "Sort a list",
    task: "In `E2`, list the names from A to Z.",
    concept:
        "`=SORT(A2:A9)` returns the list in order and spills it. The original stays as it is, and the sorted copy updates when a name changes.",
    start: "E2",
    cells: ["E2"],
    hints: ["SORT needs only the range to sort.", "Sort `A2:A9`.", "`=SORT(A2:A9)` in `E2`."],
    checks: [
        { kind: "formula", cells: "E2", functions: ["SORT"] },
        {
            kind: "value",
            cells: "E2:E9",
            expect: spilled("=SORT($A$2:$A$9)", 8),
            formula: true,
            changes: [{ set: { A3: "Zoe" }, label: "Marco's name changed to Zoe" }],
            messages: spillMessages("E2"),
        },
    ],
    pass: { lead: "Aisha to Tom.", detail: "Change a name in column A and the list re-sorts." },
    solution: [{ do: "enter", cell: "E2", text: "=SORT(A2:A9)" }],
};

const points: GuidedStep = {
    format: "guided",
    title: "Sort a table by a column",
    task: "In `G2`, list names and points with the highest points first.",
    concept:
        "SORT's second argument is the column to sort by, counted inside the range, and the third is 1 for ascending or -1 for descending: `=SORT(A2:B9,2,-1)`.",
    sheet: "keep",
    start: "G2",
    cells: ["G2"],
    hints: [
        "Sort the two columns `A2:B9` together.",
        "Points is the second column of the range, and -1 sorts largest first.",
        "`=SORT(A2:B9,2,-1)` in `G2`.",
    ],
    checks: [
        { kind: "formula", cells: "G2", anyOf: ["SORT", "SORTBY"] },
        {
            kind: "value",
            cells: "G2:H9",
            expect: spilled("=SORT($A$2:$B$9,2,-1)", 8, 2),
            formula: true,
            changes: [{ set: { B7: 95 }, label: "Kofi's points changed to 95" }],
            messages: spillMessages(
                "G2",
                "It should be {expected}. Sort by column 2 of the range, with -1 for highest first.",
            ),
        },
    ],
    pass: { lead: "Tom leads with 92 points." },
    solution: [{ do: "enter", cell: "G2", text: "=SORT(A2:B9,2,-1)" }],
};

const joined: GuidedStep = {
    format: "guided",
    title: "Sort by a column you don't show",
    task: "In `J2`, list only the names, ordered by the date each person joined, earliest first.",
    concept:
        "SORTBY sorts one range by another: `=SORTBY(A2:A9,C2:C9)`. The dates decide the order but don't appear in the result.",
    sheet: "keep",
    start: "J2",
    cells: ["J2"],
    hints: [
        "SORTBY takes the range to return, then the range to sort by.",
        "Return `A2:A9` and sort by `C2:C9`.",
        "`=SORTBY(A2:A9,C2:C9)` in `J2`.",
    ],
    checks: [
        { kind: "formula", cells: "J2", functions: ["SORTBY"] },
        {
            kind: "value",
            cells: "J2:J9",
            expect: spilled("=SORTBY($A$2:$A$9,$C$2:$C$9)", 8),
            formula: true,
            changes: [{ set: { C4: 44700 }, label: "Lena's start date moved to May 2022" }],
            messages: spillMessages("J2"),
        },
    ],
    pass: { lead: "Kofi has been here longest.", detail: "Only names show, in date order." },
    solution: [{ do: "enter", cell: "J2", text: "=SORTBY(A2:A9,C2:C9)" }],
};

export default defineExercise({
    slug: "sort-and-sortby",
    title: "SORT and SORTBY",
    description: "Sort with a formula.",
    level: "starter",
    minutes: 6,
    icon: "arrow-down-wide-narrow",
    access: "pro",
    format: "guided",
    sheet: TEAM,
    steps: [az, points, joined],
});
