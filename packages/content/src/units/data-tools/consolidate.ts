import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetPage, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { cur, R, tableCells } from "./orders";

function regionPage(name: string, rows: readonly (readonly [string, number])[]): SheetPage {
    return {
        name,
        cells: {
            A1: "Product",
            B1: "Sales",
            ...tableCells([], rows),
        },
        formats: Object.fromEntries(rows.map((_, i) => [`B${R(i + 2)}`, cur])),
    };
}

const SUMMARY_FORMATS = Object.fromEntries(
    ["B", "C"].flatMap((c) => [2, 3, 4].map((r) => [`${c}${R(r)}`, cur])),
);

/** Two regions with the same layout, and a summary sheet in front of them. */
const SAME: SheetSpec = {
    sheets: [
        {
            name: "Summary",
            cells: { A1: "Product", B1: "Total", A2: "Laptop", A3: "Monitor", A4: "Dock" },
            formats: SUMMARY_FORMATS,
        },
        regionPage("North", [
            ["Laptop", 2770],
            ["Monitor", 420],
            ["Dock", 310],
        ]),
        regionPage("South", [
            ["Laptop", 2140],
            ["Monitor", 515],
            ["Dock", 640],
        ]),
    ],
    rows: 6,
    cols: 3,
    widths: { A: 100, B: 100, C: 100 },
    headers: ["Summary!A1:C1", "North!A1:B1", "South!A1:B1"],
    locked: ["Summary!A1:C1", "Summary!A2:A4", "North!A1:B4", "South!A1:B4"],
    start: "B2",
};

const byPosition: GuidedStep = {
    format: "guided",
    title: "Same layout: add by position",
    task: "North and South list the same products in the same rows. In `B2:B4` on Summary, add up both regions' sales.",
    concept:
        "Data > Consolidate with the Sum function adds ranges cell by cell when they share a layout. A formula does the same and stays live: `=SUM(North:South!B2)` adds `B2` on every sheet from North to South.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "B2",
    cells: ["B2", "B3", "B4"],
    hints: [
        "Each product sits in the same cell on both sheets.",
        "`=SUM(North:South!B2)` adds `B2` on both sheets, or write `=North!B2+South!B2`.",
        "`=SUM(North:South!B2)` in `B2`, then select `B2:B4` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B4",
            expect: { formula: "=SUM(North:South!B2)" },
            formula: true,
            changes: [
                { set: { "North!B3": 600 }, label: "North's monitor sales changed to $600.00" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should add the same cell on North and South, which gives {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "Laptops lead at $4,910.00.",
        detail: "Change a number on North or South and the summary follows.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "=SUM(North:South!B2)" },
        { do: "select", range: "B2:B4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

/** A third region that lists its products in another order, with one the others don't sell. */
const MIXED: SheetSpec = {
    ...SAME,
    sheets: [
        {
            name: "Summary",
            cells: {
                A1: "Product",
                B1: "North and South",
                C1: "West",
                A2: "Laptop",
                A3: "Monitor",
                A4: "Dock",
                B2: "=SUM(North:South!B2)",
                B3: "=SUM(North:South!B3)",
                B4: "=SUM(North:South!B4)",
            },
            formats: SUMMARY_FORMATS,
        },
        ...(SAME.sheets ?? []).slice(1),
        regionPage("West", [
            ["Dock", 205],
            ["Laptop", 1640],
            ["Cable", 90],
            ["Monitor", 760],
        ]),
    ],
    widths: { A: 100, B: 130, C: 100 },
    headers: ["Summary!A1:C1", "North!A1:B1", "South!A1:B1", "West!A1:B1"],
    locked: ["Summary!A1:C1", "Summary!A2:B4", "North!A1:B4", "South!A1:B4", "West!A1:B5"],
    start: "C2",
};

const byLabel: GuidedStep = {
    format: "guided",
    title: "Different layout: match by name",
    task: "West lists its products in a different order. In `C2:C4` on Summary, bring in West's sales for each product by its name.",
    concept:
        "When layouts differ, Consolidate matches rows by their labels if you tick **Left column**. `SUMIF` does the same in a formula: it adds the West sales whose product matches `A2`, wherever that row is.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: MIXED,
    start: "C2",
    cells: ["C2", "C3", "C4"],
    hints: [
        "Look up each product's name in West's column A and add its sales from column B.",
        "`=SUMIF(West!$A$2:$A$5,A2,West!$B$2:$B$5)`. Lock both West ranges.",
        "`=SUMIF(West!$A$2:$A$5,A2,West!$B$2:$B$5)` in `C2`, then select `C2:C4` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C4",
            expect: { formula: "=SUMIF(West!$A$2:$A$5,A2,West!$B$2:$B$5)" },
            formula: true,
            changes: [
                { set: { "West!B3": 1800 }, label: "West's laptop sales changed to $1,800.00" },
                {
                    set: { "West!A2": "Monitor", "West!A5": "Dock" },
                    label: "West swapped the rows for docks and monitors",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should find {expected}, West's sales for that product. Reading by position picks up the wrong row.",
                },
            },
        },
    ],
    pass: {
        lead: "West sold $1,640.00 of laptops.",
        detail: "Cables aren't in the summary, so they're left out. Consolidate would add a row for them.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=SUMIF(West!$A$2:$A$5,A2,West!$B$2:$B$5)" },
        { do: "select", range: "C2:C4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const links: PredictStep = {
    format: "predict",
    title: "Numbers or links",
    task: "Suppose you built the summary with Data > Consolidate and left **Create links to source data** unticked. Then North's laptop sales are corrected.",
    sheet: SAME,
    question: "Does the summary change?",
    options: [
        "No. Consolidate wrote plain numbers",
        "Yes, straight away",
        "Yes, the next time the file opens",
    ],
    answer: 0,
    explain:
        "Without links, Consolidate pastes the results as values, so you run it again after any change. With links ticked, it writes formulas and groups the detail rows in an outline. The formulas you wrote here follow every change.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "consolidate",
    title: "Consolidate",
    description: "Combine the same report from several sheets.",
    level: "stretch",
    minutes: 7,
    icon: "merge",
    access: "pro",
    format: "guided",
    sheet: SAME,
    steps: [byPosition, byLabel, links],
});
