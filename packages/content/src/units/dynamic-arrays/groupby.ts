import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const SALES: SheetSpec = {
    rows: 14,
    cols: 10,
    cells: {
        A1: "Region",
        B1: "Product",
        C1: "Units",
        D1: "Revenue",
        A2: "North",
        B2: "Laptops",
        C2: 12,
        D2: 13200,
        A3: "South",
        B3: "Monitors",
        C3: 30,
        D3: 7200,
        A4: "East",
        B4: "Laptops",
        C4: 18,
        D4: 19800,
        A5: "North",
        B5: "Docks",
        C5: 25,
        D5: 4000,
        A6: "West",
        B6: "Monitors",
        C6: 22,
        D6: 5280,
        A7: "South",
        B7: "Laptops",
        C7: 9,
        D7: 9900,
        A8: "East",
        B8: "Docks",
        C8: 40,
        D8: 6400,
        A9: "North",
        B9: "Monitors",
        C9: 15,
        D9: 3600,
        A10: "West",
        B10: "Laptops",
        C10: 14,
        D10: 15400,
        A11: "South",
        B11: "Docks",
        C11: 18,
        D11: 2880,
        A12: "East",
        B12: "Monitors",
        C12: 26,
        D12: 6240,
        A13: "West",
        B13: "Docks",
        C13: 31,
        D13: 4960,
        F1: "Region",
        G1: "Revenue",
        I1: "Product",
        J1: "Average units",
    },
    formats: formatCells(["D", "G"], rowsFrom(2, 13), cur),
    widths: { B: 90, D: 100, G: 100, I: 90, J: 110 },
    headers: ["A1:D1", "F1:G1", "I1:J1"],
    locked: ["A1:D13", "F1:G1", "I1:J1"],
    start: "F2",
};

const byRegion: GuidedStep = {
    format: "guided",
    title: "Revenue by region",
    task: "In `F2`, total the revenue for each region with one formula.",
    concept:
        "GROUPBY takes the values to group by, the values to add up and a function: `=GROUPBY(A2:A13,D2:D13,SUM)`. It sorts the groups and adds a total row.",
    start: "F2",
    cells: ["F2"],
    hints: [
        "Group by the Region column and total the Revenue column.",
        "The third argument is the function, written without brackets: `SUM`.",
        "`=GROUPBY(A2:A13,D2:D13,SUM)` in `F2`.",
    ],
    checks: [
        { kind: "formula", cells: "F2", functions: ["GROUPBY"] },
        {
            kind: "value",
            cells: "F2:G6",
            expect: spilled("=GROUPBY($A$2:$A$13,$D$2:$D$13,SUM)", 5, 2),
            formula: true,
            changes: [
                { set: { D3: 8000 }, label: "the South's monitor revenue changed to $8,000.00" },
            ],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Group by region and add up the revenue.",
            ),
        },
    ],
    pass: {
        lead: "East leads with $32,440.00.",
        detail: "Four regions and a total, from one formula that updates with the data.",
    },
    solution: [{ do: "enter", cell: "F2", text: "=GROUPBY(A2:A13,D2:D13,SUM)" }],
};

const average: GuidedStep = {
    format: "guided",
    title: "A different summary",
    task: "In `I2`, show the average units per sale for each product.",
    concept:
        "Swap the function to change the summary. `AVERAGE`, `COUNT`, `MAX` and `MIN` work the same way as `SUM`.",
    sheet: "keep",
    start: "I2",
    cells: ["I2"],
    hints: [
        "Group by Product this time, and use the Units column.",
        "The function is `AVERAGE`.",
        "`=GROUPBY(B2:B13,C2:C13,AVERAGE)` in `I2`.",
    ],
    checks: [
        { kind: "formula", cells: "I2", functions: ["GROUPBY"] },
        {
            kind: "value",
            cells: "I2:J5",
            expect: spilled("=GROUPBY($B$2:$B$13,$C$2:$C$13,AVERAGE)", 4, 2),
            formula: true,
            tolerance: 0.001,
            changes: [{ set: { C7: 21 }, label: "the South sold 21 laptops instead of 9" }],
            messages: spillMessages(
                "I2",
                "It should be {expected}. Group by product and average the units.",
            ),
        },
    ],
    pass: { lead: "Docks sell in the biggest batches: 28.5 on average." },
    solution: [{ do: "enter", cell: "I2", text: "=GROUPBY(B2:B13,C2:C13,AVERAGE)" }],
};

const ranked: GuidedStep = {
    format: "guided",
    title: "Biggest first, no total",
    task: "Change `F2` so the regions run from highest revenue to lowest, without the total row.",
    concept:
        "GROUPBY's fourth argument says whether there are headers, the fifth whether to show totals and the sixth how to sort. `=GROUPBY(A2:A13,D2:D13,SUM,0,0,-2)` has no headers, no totals and sorts by the second column, largest first.",
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        "Add three more arguments after `SUM`.",
        "0 for no headers, 0 for no totals, and -2 to sort by column 2, largest first.",
        "`=GROUPBY(A2:A13,D2:D13,SUM,0,0,-2)` in `F2`.",
    ],
    checks: [
        { kind: "formula", cells: "F2", functions: ["GROUPBY"] },
        {
            kind: "value",
            cells: "F2:G5",
            expect: spilled("=GROUPBY($A$2:$A$13,$D$2:$D$13,SUM,0,0,-2)", 4, 2),
            formula: true,
            changes: [{ set: { D5: 20000 }, label: "the North's dock revenue rose to $20,000.00" }],
            messages: spillMessages(
                "F2",
                "It should be {expected}. Sort by the revenue column, largest first, and leave out the total.",
            ),
        },
        {
            kind: "value",
            cells: "F6:G6",
            expect: [null, null],
            messages: {
                wrong: {
                    lead: "The total row is still there.",
                    detail: "Set the fifth argument to 0 to leave it out.",
                },
            },
        },
    ],
    pass: { lead: "East, West, North, then South." },
    solution: [{ do: "enter", cell: "F2", text: "=GROUPBY(A2:A13,D2:D13,SUM,0,0,-2)" }],
};

const read: PredictStep = {
    format: "predict",
    title: "Read a GROUPBY",
    task: "Read this formula before it runs. It groups by two columns at once.",
    sheet: {
        ...SALES,
        cells: { ...SALES.cells, F1: "", G1: "", I1: "", J1: "" },
        headers: ["A1:D1"],
        start: "F2",
    },
    question: "`F2` will hold `=GROUPBY(A2:B13,D2:D13,SUM,0,0)`. How many rows does it spill?",
    options: ["4", "12", "13", "16"],
    answer: 1,
    reveal: [["F2", "=GROUPBY(A2:B13,D2:D13,SUM,0,0)"]],
    explain:
        "Grouping by Region and Product makes one group for each pair. Each of the 4 regions sells all 3 products, so there are 12 groups, and the 0 for totals leaves out the total rows.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "groupby",
    title: "GROUPBY",
    description: "A pivot in one formula.",
    level: "stretch",
    minutes: 7,
    icon: "group",
    access: "pro",
    format: "guided",
    sheet: SALES,
    steps: [byRegion, average, ranked, read],
});
