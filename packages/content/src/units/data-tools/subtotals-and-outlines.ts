import type { Check } from "@cellwise/exercises";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { cur, R } from "./orders";

/** Orders sorted by region, with a total row under each region as Data > Subtotal lays them out. */
const GROUPS: readonly (readonly [string, readonly (readonly [string, number])[]])[] = [
    [
        "East",
        [
            ["SO-1042", 315],
            ["SO-1045", 1875],
            ["SO-1049", 180],
        ],
    ],
    [
        "North",
        [
            ["SO-1041", 1280],
            ["SO-1046", 420],
            ["SO-1050", 1490],
        ],
    ],
    [
        "South",
        [
            ["SO-1043", 2140],
            ["SO-1048", 640],
        ],
    ],
    [
        "West",
        [
            ["SO-1044", 95],
            ["SO-1047", 760],
        ],
    ],
];

interface Subtotal {
    readonly region: string;
    /** The total row. */
    readonly row: number;
    readonly first: number;
    readonly last: number;
}

const { cells, subtotals, grand } = (() => {
    const out: Record<string, CellInput> = { A1: "Region", B1: "Order", C1: "Amount" };
    const totals: Subtotal[] = [];
    let row = 2;
    for (const [region, orders] of GROUPS) {
        const first = row;
        for (const [order, amount] of orders) {
            out[`A${R(row)}`] = region;
            out[`B${R(row)}`] = order;
            out[`C${R(row)}`] = amount;
            row++;
        }
        out[`A${R(row)}`] = `${region} Total`;
        totals.push({ region, row, first, last: row - 1 });
        row++;
    }
    out[`A${R(row)}`] = "Grand Total";
    return { cells: out, subtotals: totals, grand: row };
})();

const totalRows = [...subtotals.map((s) => s.row), grand];

const REPORT: SheetSpec = {
    rows: grand + 1,
    cols: 3,
    cells,
    formats: {
        ...Object.fromEntries(Array.from({ length: grand - 1 }, (_, i) => [`C${R(i + 2)}`, cur])),
        ...Object.fromEntries(totalRows.map((r) => [`A${R(r)}`, { bold: true }])),
    },
    widths: { A: 110, B: 90, C: 100 },
    headers: ["A1:C1"],
    locked: [
        "A1:C1",
        ...subtotals.flatMap((s) => [`A${R(s.first)}:C${R(s.last)}`, `A${R(s.row)}`]),
        `A${R(grand)}`,
    ],
    start: `C${R(subtotals[0]?.row ?? 2)}`,
};

const subtotalFormula = (s: Subtotal) => `=SUBTOTAL(9,C${R(s.first)}:C${R(s.last)})`;

const regionChecks: readonly Check[] = subtotals.flatMap((s): Check[] => [
    {
        kind: "value",
        cells: `C${R(s.row)}`,
        expect: { formula: subtotalFormula(s) },
        formula: true,
        changes: [
            {
                set: { [`C${R(s.first)}`]: 1000 },
                label: `the first ${s.region} order changed to $1,000.00`,
            },
        ],
        messages: {
            wrong: {
                lead: "{cell} shows {value}.",
                detail: `It should add the ${s.region} orders in \`C${R(s.first)}:C${R(s.last)}\`, which come to {expected}.`,
            },
        },
    },
    { kind: "formula", cells: `C${R(s.row)}`, functions: ["SUBTOTAL"] },
]);

const regions: GuidedStep = {
    format: "guided",
    title: "Subtotal each region",
    task: "The orders are sorted by region, with a total row under each one. In each region's total row, add up that region's amounts with `SUBTOTAL`.",
    concept:
        "Data > Subtotal writes these rows for you: at each change in Region, it adds a row with `=SUBTOTAL(9, ...)`, where 9 means sum. The list has to be sorted by the column you group on first.",
    cells: subtotals.map((s) => `C${R(s.row)}`),
    hints: [
        "`SUBTOTAL(9, range)` adds a range. Each region has its own range.",
        "East is `=SUBTOTAL(9,C2:C4)` in `C5`. The others follow the same pattern.",
        `${subtotals.map((s) => `\`${subtotalFormula(s)}\` in \`C${R(s.row)}\``).join(", ")}.`,
    ],
    checks: regionChecks,
    pass: {
        lead: "Four region totals.",
        detail: "North is the largest at $3,190.00, and West the smallest at $855.00.",
    },
    solution: subtotals.map((s) => ({
        do: "enter" as const,
        cell: `C${R(s.row)}`,
        text: subtotalFormula(s),
    })),
};

const grandTotal: GuidedStep = {
    format: "guided",
    title: "One grand total",
    task: `In \`C${R(grand)}\`, total every order with one \`SUBTOTAL\` over the whole column, \`C2:C${R(grand - 1)}\`.`,
    concept:
        "`SUBTOTAL` leaves out cells that hold other `SUBTOTAL` formulas, so one range over everything still counts each order once. `SUM` over the same range would add the region totals too.",
    sheet: "keep",
    start: `C${R(grand)}`,
    cells: [`C${R(grand)}`],
    hints: [
        "Use the same function as the region totals, over the whole column.",
        `The range runs from \`C2\` to \`C${R(grand - 1)}\`, region totals included.`,
        `\`=SUBTOTAL(9,C2:C${R(grand - 1)})\` in \`C${R(grand)}\`.`,
    ],
    checks: [
        {
            kind: "value",
            cells: `C${R(grand)}`,
            expect: { formula: `=SUBTOTAL(9,C2:C${R(grand - 1)})` },
            formula: true,
            changes: [{ set: { C3: 2000 }, label: "SO-1045 changed to $2,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "All ten orders come to {expected}. If you used SUM, it added the region totals as well, so every order counted twice.",
                },
            },
        },
        { kind: "formula", cells: `C${R(grand)}`, functions: ["SUBTOTAL"] },
    ],
    pass: {
        lead: "The grand total is $9,195.00.",
        detail: "It skipped the four region totals, so every order counts once.",
    },
    solution: [{ do: "enter", cell: `C${R(grand)}`, text: `=SUBTOTAL(9,C2:C${R(grand - 1)})` }],
};

const outline: ChoiceStep = {
    format: "choice",
    title: "Read the outline",
    cols: 1,
    task: "Data > Subtotal also groups the rows, and adds outline buttons numbered 1, 2 and 3 to the left of the row numbers. You click **2**.",
    question: "What's left showing?",
    options: [
        {
            label: "The four region totals and the grand total",
            why: "Level 2 hides the order rows and keeps a row for each group.",
        },
        {
            label: "Only the grand total",
            why: "That's level 1, the most collapsed view.",
        },
        {
            label: "Every row, with the totals in bold",
            why: "That's level 3, the full list.",
        },
    ],
    answer: 0,
    explain:
        "Each level shows one more layer of detail. Data > Group makes an outline level from rows you select, and Data > Ungroup removes it. The totals keep working when rows are collapsed, because SUBTOTAL with 9 still counts rows hidden by the outline.",
    hints: ["Level 1 is the least detail and level 3 the most.", "Level 2 sits in between."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "subtotals-and-outlines",
    title: "Subtotals and outlines",
    description: "Total each group and fold the detail away.",
    level: "stretch",
    minutes: 7,
    icon: "list-tree",
    access: "pro",
    format: "guided",
    sheet: REPORT,
    steps: [regions, grandTotal, outline],
});
