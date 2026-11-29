import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const ORDERS: Readonly<Record<string, CellInput>> = {
    A1: "Order",
    B1: "Region",
    C1: "Amount",
    A2: 1041,
    B2: "North",
    C2: 320,
    A3: 1042,
    B3: "South",
    C3: 185,
    A4: 1043,
    B4: "North",
    C4: 410,
    A5: 1044,
    B5: "East",
    C5: 95,
    A6: 1045,
    B6: "West",
    C6: 260,
    A7: 1046,
    B7: "South",
    C7: 150,
    A8: 1047,
    B8: "East",
    C8: 230,
    A9: 1048,
    B9: "North",
    C9: 175,
};

const base = (
    cells: Readonly<Record<string, CellInput>>,
    start: string,
    money: readonly string[] = ["C", "F"],
): SheetSpec => ({
    rows: 10,
    cols: 8,
    cells: { ...ORDERS, ...cells },
    formats: formatCells(money, rowsFrom(2, 9), cur),
    widths: { E: 90, F: 100, G: 90 },
    headers: ["A1:C1", "E1:G1"],
    locked: ["A1:C9", "E1:G1"],
    start,
});

const LIST = base({ E1: "Regions", F1: "Total", G1: "Count", E2: "=UNIQUE(B2:B9)" }, "G2");

const count: PredictStep = {
    format: "predict",
    title: "Point at the whole spill",
    task: "`E2` holds `=UNIQUE(B2:B9)`, which spills the list of regions. Read the formula below before it runs.",
    concept:
        "Put # after the first cell of a spill to mean all of it. `E2#` grows and shrinks with the list.",
    sheet: LIST,
    question: "`G2` will hold `=ROWS(E2#)`. What does it show?",
    options: ["1", "4", "8", "#REF!"],
    answer: 1,
    reveal: [["G2", "=ROWS(E2#)"]],
    explain:
        "`E2#` is the whole spill from `E2`: North, South, East and West. Add an order from a fifth region and it shows 5 without any edit.",
    solution: [{ do: "press", key: "2" }],
};

const totals: GuidedStep = {
    format: "guided",
    title: "Total each region",
    task: "In `F2`, total the amounts for every region in the list. Use `E2#` so the totals follow the list.",
    concept:
        "SUMIF accepts a whole spill as its condition and returns one total for each item: `=SUMIF(B2:B9,E2#,C2:C9)`.",
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5"],
    hints: [
        "SUMIF takes the range to test, the condition and the range to add.",
        "Use `E2#` as the condition, so each region gets its own total.",
        "`=SUMIF(B2:B9,E2#,C2:C9)` in `F2`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            banned: [
                {
                    pattern: "^(?!.*E2#)",
                    message: {
                        lead: "`F2` doesn't read `E2#`.",
                        detail: "Use the spill reference so a new region gets a total too.",
                    },
                },
            ],
        },
        {
            kind: "value",
            cells: "F2:F5",
            expect: spilled("=SUMIF($B$2:$B$9,$E$2#,$C$2:$C$9)", 4),
            formula: true,
            changes: [{ set: { C3: 500 }, label: "order 1042 changed to $500.00" }],
            messages: spillMessages("F2"),
        },
    ],
    pass: {
        lead: "North comes to $905.00.",
        detail: "Four totals from one formula, one for each region in `E2#`.",
    },
    solution: [{ do: "enter", cell: "F2", text: "=SUMIF(B2:B9,E2#,C2:C9)" }],
};

const blocked: PredictStep = {
    format: "predict",
    title: "Something in the way",
    task: "Someone typed a note in `E4`. The list of regions is about to go in `E2`.",
    sheet: base({ E1: "Regions", E4: "check" }, "E2"),
    question: "`E2` will hold `=UNIQUE(B2:B9)`. What does it show?",
    options: ["North, with the list stopping above `E4`", "#SPILL!", "#N/A", "check"],
    answer: 1,
    reveal: [["E2", "=UNIQUE(B2:B9)"]],
    explain:
        "A spill needs every cell it covers to be empty. `E4` is in the way, so `E2` shows #SPILL! and nothing spills. Clear `E4` and the list fills in.",
    solution: [{ do: "press", key: "2" }],
};

const clear: GuidedStep = {
    format: "guided",
    title: "Clear the way",
    task: "Clear `E4` so the list of regions can spill.",
    sheet: "keep",
    start: "E4",
    cells: ["E2", "E3", "E4", "E5"],
    hints: ["Select `E4`.", "Press Delete."],
    checks: [
        {
            kind: "value",
            cells: "E2:E5",
            expect: ["North", "South", "East", "West"],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Delete the note in `E4` and the list fills in.",
                },
            },
        },
    ],
    pass: { lead: "The list spills again." },
    solution: [
        { do: "select", range: "E4" },
        { do: "press", key: "Delete" },
    ],
};

const at: PredictStep = {
    format: "predict",
    title: "Just one value",
    task: "Older workbooks open with an @ in some formulas. Read this one before it runs.",
    concept:
        "@ asks for one value instead of a spill. From a range, it takes the value in the formula's own row.",
    sheet: base({ E1: "Amount" }, "E5", ["C", "E"]),
    question: "`E5` will hold `=@C2:C9`. What does it show?",
    options: ["$1,825.00", "$95.00", "#SPILL!", "All eight amounts"],
    answer: 1,
    reveal: [["E5", "=@C2:C9"]],
    explain:
        "`E5` is in row 5, so @ takes `C5`: $95.00. Excel adds @ to formulas from versions before dynamic arrays so they still return one value.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "the-spill-range",
    title: "The spill range",
    description: "Point at a whole spill with #, fix #SPILL! and read @.",
    level: "starter",
    minutes: 6,
    icon: "scan-eye",
    access: "pro",
    format: "predict",
    sheet: LIST,
    steps: [count, totals, blocked, clear, at],
});
