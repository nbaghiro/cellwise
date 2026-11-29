import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;

const SALES: Readonly<Record<string, CellInput>> = {
    A1: "Region",
    B1: "Channel",
    C1: "Revenue",
    A2: "North",
    B2: "Online",
    C2: 8400,
    A3: "North",
    B3: "Store",
    C3: 5600,
    A4: "South",
    B4: "Online",
    C4: 6300,
    A5: "South",
    B5: "Store",
    C5: 9100,
    A6: "East",
    B6: "Online",
    C6: 11200,
    A7: "East",
    B7: "Store",
    C7: 4800,
    A8: "West",
    B8: "Online",
    C8: 7000,
    A9: "West",
    B9: "Store",
    C9: 7600,
};

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const SHARE: SheetSpec = {
    rows: 10,
    cols: 8,
    cells: { ...SALES, E1: "Online share" },
    formats: { ...formatCells(["C"], rowsFrom(2, 9), cur), E2: pct },
    widths: { C: 100, E: 110 },
    headers: ["A1:C1", "E1"],
    locked: ["A1:C9", "E1"],
    start: "E2",
};

const online: ChallengeStep = {
    format: "challenge",
    title: "Online's share",
    task: "In `E2`, work out what share of all revenue came from the Online channel.",
    concept:
        "PERCENTOF divides the sum of some values by the sum of all of them. It takes the subset first, then the whole.",
    sheet: SHARE,
    cells: ["E2"],
    hints: [
        "You need Online's revenue divided by all revenue.",
        "PERCENTOF takes the subset, then the whole: FILTER gives the subset.",
        '`=PERCENTOF(FILTER(C2:C9,B2:B9="Online"),C2:C9)` in `E2`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "E2",
            expect: { formula: '=PERCENTOF(FILTER(C2:C9,B2:B9="Online"),C2:C9)' },
            formula: true,
            tolerance: 0.0001,
            changes: [
                { set: { C3: 9000 }, label: "the North's store revenue rose to $9,000.00" },
                { set: { B7: "Online" }, label: "the East's store sales were moved to Online" },
            ],
        },
    ],
    pass: SOLVED,
    solutions: [
        '=PERCENTOF(FILTER(C2:C9,B2:B9="Online"),C2:C9)',
        '=SUMIF(B2:B9,"Online",C2:C9)/SUM(C2:C9)',
    ],
    solution: [{ do: "enter", cell: "E2", text: '=PERCENTOF(FILTER(C2:C9,B2:B9="Online"),C2:C9)' }],
};

const REGIONS: SheetSpec = {
    rows: 10,
    cols: 8,
    cells: { ...SALES, E1: "Region", F1: "Share" },
    formats: {
        ...formatCells(["C"], rowsFrom(2, 9), cur),
        ...formatCells(["F"], rowsFrom(2, 6), pct),
    },
    widths: { C: 100, E: 90, F: 90 },
    headers: ["A1:C1", "E1:F1"],
    locked: ["A1:C9", "E1:F1"],
    start: "E2",
};

const byRegion: ChallengeStep = {
    format: "challenge",
    title: "Each region's share",
    task: "In `E2`, list each region with its share of all revenue, and a total of 100% at the bottom.",
    concept:
        "PERCENTOF also works as GROUPBY's function, in place of SUM. Each group then shows its share of the whole.",
    sheet: REGIONS,
    cells: ["E2"],
    hints: [
        "Group by region, as GROUPBY does.",
        "Use PERCENTOF as the function, without brackets.",
        "`=GROUPBY(A2:A9,C2:C9,PERCENTOF)` in `E2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:F6",
            expect: spilled("=GROUPBY($A$2:$A$9,$C$2:$C$9,PERCENTOF)", 5, 2),
            formula: true,
            tolerance: 0.0001,
            changes: [
                { set: { C6: 20000 }, label: "the East's online revenue rose to $20,000.00" },
            ],
            messages: spillMessages(
                "E2",
                "It should be {expected}. Each region's revenue as a share of the total.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: ["=GROUPBY(A2:A9,C2:C9,PERCENTOF)"],
    solution: [{ do: "enter", cell: "E2", text: "=GROUPBY(A2:A9,C2:C9,PERCENTOF)" }],
};

const shape: PredictStep = {
    format: "predict",
    title: "Two ways at once",
    task: "PIVOTBY groups by rows and columns at the same time, like a PivotTable. Read this formula and picture what it returns.",
    concept:
        "`=PIVOTBY(A2:A9,B2:B9,C2:C9,SUM)` takes the row groups, the column groups, the values and a function.",
    sheet: { ...SHARE, cells: { ...SALES }, headers: ["A1:C1"], start: "E2" },
    question: "What does `=PIVOTBY(A2:A9,B2:B9,C2:C9,SUM)` return?",
    options: [
        "One total for each region",
        "Regions down the side, channels across the top, with totals",
        "One row for each sale, sorted by region",
        "The revenue of the first region only",
    ],
    answer: 1,
    reveal: [["E2", "=PIVOTBY(A2:A9,B2:B9,C2:C9,SUM)"]],
    explain:
        "Regions become the rows and channels the columns. Each cell holds that region's revenue in that channel, with a total row and a total column.",
    solution: [{ do: "press", key: "2" }],
};

const PIVOT: SheetSpec = {
    rows: 10,
    cols: 8,
    cells: { ...SALES },
    formats: {
        ...formatCells(["C"], rowsFrom(2, 9), cur),
        ...formatCells(["F", "G", "H"], rowsFrom(3, 7), cur),
    },
    widths: { C: 100, E: 80, F: 90, G: 90, H: 90 },
    headers: ["A1:C1"],
    locked: ["A1:C9"],
    start: "E2",
};

const pivot: ChallengeStep = {
    format: "challenge",
    title: "Region by channel",
    task: "In `E2`, write one formula that shows each region's revenue by channel, with totals.",
    sheet: PIVOT,
    cells: ["E2"],
    hints: [
        "PIVOTBY takes the row groups, the column groups, the values and a function.",
        "Regions are in `A2:A9`, channels in `B2:B9` and revenue in `C2:C9`.",
        "`=PIVOTBY(A2:A9,B2:B9,C2:C9,SUM)` in `E2`.",
    ],
    checks: [
        { kind: "formula", cells: "E2", functions: ["PIVOTBY"] },
        {
            kind: "value",
            cells: "E2:H7",
            expect: spilled("=PIVOTBY($A$2:$A$9,$B$2:$B$9,$C$2:$C$9,SUM)", 6, 4),
            formula: true,
            changes: [{ set: { C3: 9000 }, label: "the North's store revenue rose to $9,000.00" }],
            messages: spillMessages(
                "E2",
                "It should be {expected}. Regions down the side, channels across, summed.",
            ),
        },
    ],
    pass: SOLVED,
    solutions: ["=PIVOTBY(A2:A9,B2:B9,C2:C9,SUM)"],
    solution: [{ do: "enter", cell: "E2", text: "=PIVOTBY(A2:A9,B2:B9,C2:C9,SUM)" }],
};

export default defineExercise({
    slug: "pivotby-and-percentof",
    title: "PIVOTBY and PERCENTOF",
    description: "Summarise by rows and columns, and show shares of a total.",
    level: "stretch",
    minutes: 7,
    icon: "sheet",
    access: "pro",
    format: "challenge",
    steps: [online, byRegion, shape, pivot],
});
