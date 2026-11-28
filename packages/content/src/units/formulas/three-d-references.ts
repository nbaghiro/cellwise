import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetPage, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const ITEMS = ["Coffee", "Tea", "Pastries", "Sandwiches"];
const R = (row: number) => String(row);

/** One month's sheet: the same items in the same rows, so a 3-D reference lines up. */
function month(name: string, sales: readonly number[]): SheetPage {
    const cells: Record<string, string | number> = { A1: "Item", B1: "Sales" };
    ITEMS.forEach((item, i) => {
        cells[`A${R(i + 2)}`] = item;
        cells[`B${R(i + 2)}`] = sales[i] ?? 0;
    });
    return {
        name,
        cells,
        formats: Object.fromEntries(ITEMS.map((_, i) => [`B${R(i + 2)}`, cur])),
    };
}

const QUARTER: SheetSpec = {
    sheets: [
        {
            name: "Summary",
            cells: {
                A1: "Item",
                B1: "Quarter",
                C1: "Monthly average",
                ...Object.fromEntries(ITEMS.map((item, i) => [`A${R(i + 2)}`, item])),
            },
            formats: Object.fromEntries(
                ["B", "C"].flatMap((c) => ITEMS.map((_, i) => [c + R(i + 2), cur])),
            ),
        },
        month("Jan", [4200, 1250, 2810, 3360]),
        month("Feb", [3900, 1380, 2640, 3105]),
        month("Mar", [4650, 1190, 3020, 3540]),
    ],
    rows: 6,
    cols: 3,
    widths: { A: 110, B: 100, C: 140 },
    locked: ["Summary!A1:C1", "Summary!A2:A5", "Jan!A1:B5", "Feb!A1:B5", "Mar!A1:B5"],
    headers: ["Summary!A1:C1", "Jan!A1:B1", "Feb!A1:B1", "Mar!A1:B1"],
    start: "B2",
};

const total: GuidedStep = {
    format: "guided",
    title: "One total across three sheets",
    task: "In `B2` on Summary, add up Coffee's sales on the Jan, Feb and Mar sheets with one reference. Fill it down to `B5`.",
    concept:
        "A 3-D reference covers the same cell on a run of sheets: `Jan:Mar!B2` means `B2` on Jan, on Mar and on every sheet between them. `=SUM(Jan:Mar!B2)` adds them all.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "Name the first and last sheet with a colon between them, then the cell.",
        "Type `=SUM(Jan:Mar!B2)` in `B2`.",
        "`=SUM(Jan:Mar!B2)` in `B2`, then select `B2:B5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "formula",
            cells: "B2:B5",
            functions: ["SUM"],
            banned: [
                {
                    pattern: "Jan!\\$?B\\$?\\d+\\s*[+,]",
                    message: {
                        lead: "That adds the sheets one at a time.",
                        detail: "It works today, but a month added between Jan and Mar won't be counted. Use one 3-D reference: `Jan:Mar!B2`.",
                    },
                },
            ],
            messages: {
                function: {
                    lead: "{cell} doesn't use SUM.",
                    detail: "Wrap the 3-D reference in SUM: `=SUM(Jan:Mar!B2)`.",
                },
            },
        },
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: "=SUM(Jan:Mar!B2)" },
            formula: true,
            changes: [
                { set: { "Feb!B3": 2000 }, label: "February's tea sales changed to $2,000.00" },
            ],
        },
    ],
    pass: {
        lead: "Coffee sold $12,750.00 in the quarter.",
        detail: "Each row reads its own item on all three months.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "=SUM(Jan:Mar!B2)" },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const average: GuidedStep = {
    format: "guided",
    title: "Average across the months",
    task: "In `C2`, work out Coffee's average month with a 3-D reference. Fill it down to `C5`.",
    concept:
        "Most functions that take a range take a 3-D reference too, including AVERAGE, MIN, MAX and COUNT. Sheets moved outside Jan and Mar drop out of the reference, and sheets moved between them join it.",
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "Same reference as before, with a different function.",
        "AVERAGE takes the same `Jan:Mar!B2`.",
        "`=AVERAGE(Jan:Mar!B2)` in `C2`, then fill down to `C5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=AVERAGE(Jan:Mar!B2)" },
            formula: true,
            changes: [
                { set: { "Mar!B4": 4000 }, label: "March's pastry sales changed to $4,000.00" },
            ],
        },
    ],
    pass: {
        lead: "Coffee averages $4,250.00 a month.",
        detail: "A sheet placed between Jan and Mar would count in both columns, so keep the month tabs in order.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=AVERAGE(Jan:Mar!B2)" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "three-d-references",
    title: "3-D references",
    description: "One total across monthly sheets.",
    level: "core",
    minutes: 6,
    icon: "layers-2",
    access: "pro",
    format: "guided",
    sheet: QUARTER,
    steps: [total, average],
});
