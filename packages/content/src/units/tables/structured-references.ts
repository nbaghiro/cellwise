import type { ChoiceStep, ChoiceVisual } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** Eight orders in a table called Sales, with a summary beside it. */
const SALES: SheetSpec = {
    rows: 10,
    cols: 7,
    cells: {
        A1: "Order",
        B1: "Region",
        C1: "Rep",
        D1: "Amount",
        A2: "SO-1041",
        B2: "North",
        C2: "Ana",
        D2: 420,
        A3: "SO-1042",
        B3: "South",
        C3: "Ben",
        D3: 1280,
        A4: "SO-1043",
        B4: "East",
        C4: "Chen",
        D4: 315,
        A5: "SO-1044",
        B5: "North",
        C5: "Dee",
        D5: 760,
        A6: "SO-1045",
        B6: "West",
        C6: "Ana",
        D6: 2140,
        A7: "SO-1046",
        B7: "South",
        C7: "Ben",
        D7: 95,
        A8: "SO-1047",
        B8: "East",
        C8: "Chen",
        D8: 640,
        A9: "SO-1048",
        B9: "North",
        C9: "Dee",
        D9: 1875,
        F1: "Region",
        G1: "Amount",
        F2: "All",
        F3: "North",
        F4: "South",
        F5: "East",
        F6: "West",
    },
    formats: Object.fromEntries(
        ["D", "G"].flatMap((c) => [2, 3, 4, 5, 6, 7, 8, 9].map((r) => [c + R(r), cur])),
    ),
    tables: [{ name: "Sales", range: "A1:D9" }],
    widths: { A: 86, B: 76, C: 70, D: 96, F: 80, G: 100 },
    locked: ["A1:D9", "F1:G1", "F2:F6"],
    headers: ["A1:D1", "F1:G1"],
    start: "G2",
};

const TABLE_ADDRESSES = "(^|[^A-Za-z0-9_])\\$?[A-D]\\$?[0-9]";

const range = (highlight: readonly [number, number, number, number]): ChoiceVisual => ({
    kind: "range",
    rows: [
        ["Order", "Amount"],
        ["SO-1041", "420"],
        ["SO-1042", "1,280"],
        ["SO-1043", "315"],
    ],
    highlight,
});

const covers: ChoiceStep = {
    format: "choice",
    title: "What Sales[Amount] covers",
    task: "A structured reference names a table and one of its columns: `Sales[Amount]`.",
    question: "Which cells does `Sales[Amount]` refer to?",
    cols: 3,
    options: [
        {
            label: "The column with its header",
            visual: range([0, 1, 3, 1]),
            why: "The header is left out. `Sales[[#All],[Amount]]` would include it.",
        },
        {
            label: "The column's values",
            visual: range([1, 1, 3, 1]),
            why: "Right. The header is left out, so the reference is ready to total.",
        },
        {
            label: "The whole table",
            visual: range([0, 0, 3, 1]),
            why: "That's `Sales[#All]`. Naming a column narrows it to that column.",
        },
    ],
    answer: 1,
    explain:
        "`Sales[Amount]` is the values in the Amount column, without the header. When rows are added, it grows to include them.",
    hints: [
        "A total shouldn't include the word Amount.",
        "The reference covers the data under the header.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const total: GuidedStep = {
    format: "guided",
    title: "Total by name",
    task: "In `G2`, total every order with `Sales[Amount]`.",
    concept:
        "Type `=SUM(Sales[` and Excel lists the table's columns. Pick Amount, then close both brackets.",
    sheet: SALES,
    start: "G2",
    cells: ["G2"],
    hints: [
        "SUM, with the table's name and the column in square brackets.",
        "`=SUM(Sales[Amount])` in `G2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2",
            expect: { formula: "=SUM(Sales[Amount])" },
            formula: true,
            changes: [{ set: { D3: 1500 }, label: "order SO-1042 changed to $1,500.00" }],
        },
        {
            kind: "formula",
            cells: "G2",
            functions: ["SUM"],
            banned: [
                {
                    pattern: TABLE_ADDRESSES,
                    flags: "i",
                    message: {
                        lead: "`G2` uses cell addresses.",
                        detail: "Write the column as `Sales[Amount]` so it grows with the table.",
                    },
                },
            ],
        },
    ],
    pass: { lead: "$7,525.00 across eight orders." },
    solution: [{ do: "enter", cell: "G2", text: "=SUM(Sales[Amount])" }],
};

const regions: GuidedStep = {
    format: "guided",
    title: "Total each region",
    task: "In `G3`, total North's orders with SUMIFS, reading the region from `F3`. Then fill it down to `G6`.",
    concept:
        "Column names work in any function. `=SUMIFS(Sales[Amount],Sales[Region],F3)` adds the amounts whose region matches `F3`. The column names stay put as you fill, and `F3` moves down.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: "keep",
    start: "G3",
    cells: ["G3", "G4", "G5", "G6"],
    hints: [
        "SUMIFS takes the column to add, then the column to test and what to look for.",
        "`=SUMIFS(Sales[Amount],Sales[Region],F3)`, then fill down.",
        "`=SUMIFS(Sales[Amount],Sales[Region],F3)` in `G3`, then select `G3:G6` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "G3:G6",
            expect: { formula: "=SUMIFS(Sales[Amount],Sales[Region],F3)" },
            formula: true,
            changes: [{ set: { D9: 2000 }, label: "order SO-1048 changed to $2,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}, the total for the region beside it.",
                },
            },
        },
        {
            kind: "formula",
            cells: "G3:G6",
            functions: ["SUMIFS"],
            banned: [
                {
                    pattern: TABLE_ADDRESSES,
                    flags: "i",
                    message: {
                        lead: "{cell} uses cell addresses for the table.",
                        detail: "Use `Sales[Amount]` and `Sales[Region]` so it grows with the table.",
                    },
                },
            ],
        },
    ],
    pass: {
        lead: "North leads with $3,055.00.",
        detail: "The four regions add up to the total in `G2`.",
    },
    solution: [
        { do: "enter", cell: "G3", text: "=SUMIFS(Sales[Amount],Sales[Region],F3)" },
        { do: "select", range: "G3:G6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "structured-references",
    title: "Structured references",
    description: "Read and write formulas like =Sales[Amount].",
    level: "core",
    minutes: 6,
    icon: "table-properties",
    access: "pro",
    format: "guided",
    sheet: SALES,
    steps: [covers, total, regions],
});
