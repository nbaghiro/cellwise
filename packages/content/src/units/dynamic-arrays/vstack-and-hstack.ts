import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const STORES: SheetSpec = {
    rows: 11,
    cols: 8,
    cells: {
        A1: "Riverside",
        A2: "Rep",
        B2: "Sales",
        A3: "Ana",
        B3: 4200,
        A4: "Ben",
        B4: 3850,
        A5: "Chen",
        B5: 5100,
        A6: "Dee",
        B6: 2900,
        D1: "Old Town",
        D2: "Rep",
        E2: "Sales",
        D3: "Eli",
        E3: 4650,
        D4: "Fay",
        E4: 3300,
        D5: "Gus",
        E5: 4980,
        G1: "Both stores",
        G2: "Rep",
        H2: "Sales",
    },
    formats: formatCells(["B", "E", "H"], rowsFrom(3, 10), cur),
    widths: { A: 90, D: 90, G: 90, H: 100 },
    headers: ["A1:B2", "D1:E2", "G1:H2"],
    locked: ["A1:B6", "D1:E5", "G1:H2"],
    start: "G3",
};

const stack: GuidedStep = {
    format: "guided",
    title: "Stack two lists",
    task: "In `G3`, put both stores' reps and sales into one list: Riverside first, then Old Town.",
    concept:
        "`=VSTACK(A3:B6,D3:E5)` puts the second range under the first and spills the lot. Change a figure in either store and the combined list follows.",
    start: "G3",
    cells: ["G3"],
    hints: [
        "VSTACK takes the ranges to stack, top to bottom.",
        "Stack `A3:B6` and `D3:E5`, without their headers.",
        "`=VSTACK(A3:B6,D3:E5)` in `G3`.",
    ],
    checks: [
        { kind: "formula", cells: "G3", functions: ["VSTACK"] },
        {
            kind: "value",
            cells: "G3:H9",
            expect: spilled("=VSTACK($A$3:$B$6,$D$3:$E$5)", 7, 2),
            formula: true,
            changes: [{ set: { E4: 3600 }, label: "Fay's sales changed to $3,600.00" }],
            messages: spillMessages(
                "G3",
                "It should be {expected}. Stack Riverside's rows, then Old Town's.",
            ),
        },
    ],
    pass: { lead: "Seven reps in one list." },
    solution: [{ do: "enter", cell: "G3", text: "=VSTACK(A3:B6,D3:E5)" }],
};

const ranked: GuidedStep = {
    format: "guided",
    title: "Stack, then sort",
    task: "Change `G3` so the combined list is sorted by sales, highest first.",
    concept:
        "VSTACK returns an array, so it can go straight into SORT: `=SORT(VSTACK(A3:B6,D3:E5),2,-1)`.",
    sheet: "keep",
    start: "G3",
    cells: ["G3"],
    hints: [
        "Wrap the VSTACK in SORT.",
        "Sort by column 2, with -1 for highest first.",
        "`=SORT(VSTACK(A3:B6,D3:E5),2,-1)` in `G3`.",
    ],
    checks: [
        { kind: "formula", cells: "G3", functions: ["VSTACK", "SORT"] },
        {
            kind: "value",
            cells: "G3:H9",
            expect: spilled("=SORT(VSTACK($A$3:$B$6,$D$3:$E$5),2,-1)", 7, 2),
            formula: true,
            changes: [{ set: { B6: 6000 }, label: "Dee's sales changed to $6,000.00" }],
            messages: spillMessages(
                "G3",
                "It should be {expected}. Sort by the sales column, highest first.",
            ),
        },
    ],
    pass: { lead: "Chen leads both stores with $5,100.00." },
    solution: [{ do: "enter", cell: "G3", text: "=SORT(VSTACK(A3:B6,D3:E5),2,-1)" }],
};

const QUARTERS: SheetSpec = {
    rows: 8,
    cols: 12,
    cells: {
        A1: "First half",
        A2: "Product",
        B2: "Q1",
        C2: "Q2",
        A3: "Kettles",
        B3: 1240,
        C3: 1310,
        A4: "Toasters",
        B4: 860,
        C4: 905,
        A5: "Blenders",
        B5: 1475,
        C5: 1390,
        A6: "Mixers",
        B6: 620,
        C6: 700,
        E1: "Second half",
        E2: "Q3",
        F2: "Q4",
        E3: 1280,
        F3: 1650,
        E4: 940,
        F4: 1105,
        E5: 1320,
        F5: 1710,
        E6: 655,
        F6: 890,
        H1: "Year",
    },
    widths: { A: 100, H: 100 },
    headers: ["A1:C2", "E1:F2", "H1"],
    locked: ["A1:C6", "E1:F6", "H1"],
    start: "H2",
};

const side: GuidedStep = {
    format: "guided",
    title: "Side by side",
    task: "In `H2`, build the year's table: the first half's columns with the second half's beside them, headers included.",
    concept:
        "`=HSTACK(A2:C6,E2:F6)` puts ranges next to each other, left to right. Both need the same number of rows.",
    sheet: QUARTERS,
    start: "H2",
    cells: ["H2"],
    hints: [
        "HSTACK takes the ranges to put side by side.",
        "Use `A2:C6` and `E2:F6`, headers included.",
        "`=HSTACK(A2:C6,E2:F6)` in `H2`.",
    ],
    checks: [
        { kind: "formula", cells: "H2", functions: ["HSTACK"] },
        {
            kind: "value",
            cells: "H2:L6",
            expect: spilled("=HSTACK($A$2:$C$6,$E$2:$F$6)", 5, 5),
            formula: true,
            changes: [{ set: { F5: 1800 }, label: "Q4 blenders changed to 1,800" }],
            messages: spillMessages(
                "H2",
                "It should be {expected}. Put `A2:C6` first and `E2:F6` beside it.",
            ),
        },
    ],
    pass: { lead: "One table for the year, Q1 to Q4." },
    solution: [{ do: "enter", cell: "H2", text: "=HSTACK(A2:C6,E2:F6)" }],
};

export default defineExercise({
    slug: "vstack-and-hstack",
    title: "VSTACK and HSTACK",
    description: "Combine ranges into one.",
    level: "core",
    minutes: 6,
    icon: "rows-2",
    access: "pro",
    format: "guided",
    sheet: STORES,
    steps: [stack, ranked, side],
});
