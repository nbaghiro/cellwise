import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Check, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const R = (r: number) => String(r);

/** An export that names each region once, on the first row of its group. */
const EXPORT: SheetSpec = {
    rows: 11,
    cols: 4,
    cells: {
        A1: "Region",
        B1: "Units",
        C1: "Price",
        D1: "Revenue",
        A2: "North",
        A5: "South",
        A8: "East",
        B2: 40,
        B3: 25,
        B4: 31,
        B5: 18,
        B6: 52,
        B7: 27,
        B8: 36,
        B9: 22,
        B10: 45,
        C2: 12,
        C3: 18,
        C4: 24,
        C5: 12,
        C6: 18,
        C7: 24,
        C8: 12,
        C9: 18,
        C10: 24,
        ...Object.fromEntries(rows.map((r) => [`D${R(r)}`, `=B${R(r)}*C${R(r)}`])),
        D7: 648,
    },
    formats: Object.fromEntries(["C", "D"].flatMap((c) => rows.map((r) => [`${c}${R(r)}`, cur]))),
    widths: { A: 90, D: 100 },
    locked: ["A1:D1", "A2", "A5", "A8", "B2:C10"],
    headers: ["A1:D1"],
    start: "A2",
};

/** The blank cells under each region, each filled from the cell above. */
const BLOCKS = [
    ["A3:A4", "=A2", "North"],
    ["A6:A7", "=A5", "South"],
    ["A9:A10", "=A8", "East"],
] as const;

const blankChecks: Check[] = BLOCKS.map(([cells, formula, region]) => ({
    kind: "value",
    cells,
    expect: { formula },
    formula: true,
    changes: [
        {
            set: { [formula.slice(1)]: `${region} region` },
            label: `${formula.slice(1)} changed to ${region} region`,
        },
    ],
    messages: {
        empty: {
            lead: "{cell} is still blank.",
            detail: "Select the blanks with Go To Special, type `=A2` and press [[fillSelection]].",
        },
        typed: {
            lead: "{cell} holds typed text.",
            detail: "Fill the blanks with a formula that reads the cell above, so they follow the region names.",
        },
        wrong: {
            lead: "{cell} shows {value}.",
            detail: "Each blank should read the cell directly above it.",
        },
    },
}));

const blanks: GuidedStep = {
    format: "guided",
    title: "Fill the blanks",
    task: "Column `A` names each region once, with blanks below it. Fill every blank in `A2:A10` with the region above it, using Go To Special and [[fillSelection]].",
    concept:
        "Select `A2:A10`, press F5 or Ctrl+G, click Special and choose Blanks: only the empty cells stay selected, and the first one, `A3`, is active. Type `=A2`, the cell above it, and press [[fillSelection]]. Each blank gets its own copy, pointing at the cell above.",
    keys: [
        ["Go To", "F5 or Ctrl+G"],
        ["Fill the selection", "[[fillSelection]]"],
    ],
    start: "A2",
    cells: ["A3", "A4", "A6", "A7", "A9", "A10"],
    hints: [
        "Selecting the blanks first means one entry can fill all six.",
        "Select `A2:A10`, then F5, Special, Blanks. Type `=A2` and press [[fillSelection]].",
        "`A3` holds `=A2`, `A4` holds `=A3`, and so on down to `A10`.",
    ],
    checks: blankChecks,
    pass: {
        lead: "Every row names its region.",
        detail: "Now the column can be sorted, filtered and counted.",
    },
    solution: BLOCKS.flatMap(([cells, formula]) => {
        const [first, last] = cells.split(":");
        const top = Number(first?.slice(1));
        const bottom = Number(last?.slice(1));
        const above = Number(formula.slice(2));
        return Array.from({ length: bottom - top + 1 }, (_, i) => ({
            do: "enter" as const,
            cell: `A${R(top + i)}`,
            text: `=A${R(above + i)}`,
        }));
    }),
};

const constants: PredictStep = {
    format: "predict",
    title: "Find the typed number",
    task: "Column `D` should be formulas all the way down, but someone typed over one cell. Go To Special, then Constants with only Numbers ticked, would select it.",
    sheet: "keep",
    start: "D2",
    question:
        "Which cell in `D2:D10` holds a typed number? Select cells and read the formula bar if you need to.",
    options: ["D4", "D7", "D9", "None of them"],
    answer: 1,
    explain:
        "`D7` holds 648 rather than `=B7*C7`. It shows the right amount today, but it won't change when the units or price do. Go To Special, Constants finds typed values like this in a column of formulas.",
    solution: [{ do: "press", key: "2" }],
};

const restore: GuidedStep = {
    format: "guided",
    title: "Put the formula back",
    task: "Restore the revenue formula in `D7`, so every cell in `D2:D10` is units times price.",
    sheet: "keep",
    start: "D7",
    cells: ["D7"],
    hints: [
        "Copy the formula from the cell above, or write it again.",
        "`D6` holds `=B6*C6`. Row 7 needs the same with 7.",
        "`=B7*C7` in `D7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D10",
            expect: { formula: "=B2*C2" },
            formula: true,
            changes: [{ set: { B7: 30 }, label: "row 7's units changed to 30" }],
            messages: {
                typed: {
                    lead: "{cell} still holds a typed number.",
                    detail: "Write `=B7*C7` so it follows the units and price.",
                },
            },
        },
    ],
    pass: { lead: "The column is formulas again." },
    solution: [{ do: "enter", cell: "D7", text: "=B7*C7" }],
};

const visible: PredictStep = {
    format: "predict",
    title: "Copy what you can see",
    task: "Rows 4 to 6 are hidden by hand. You select `A1:D10`, copy it and paste it into a new sheet.",
    sheet: {
        ...EXPORT,
        cells: { ...EXPORT.cells, D7: "=B7*C7" },
        hidden: { Sheet1: [4, 5, 6] },
        locked: ["A1:D10"],
    },
    start: "A1",
    question: "What arrives in the new sheet?",
    options: [
        "All ten rows, hidden ones included",
        "Only the seven rows you can see",
        "Nothing, because the range has hidden rows",
    ],
    answer: 0,
    explain:
        "Copying a range takes hidden rows with it. To leave them out, select the range, use Go To Special, then Visible cells only, and copy that. Rows hidden by a filter are the exception: Excel copies only the visible rows.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "go-to-special",
    title: "Go To Special",
    description: "Select blanks, typed values or visible cells in one go.",
    level: "core",
    minutes: 7,
    icon: "scan-eye",
    access: "free",
    format: "guided",
    sheet: EXPORT,
    steps: [blanks, constants, restore, visible],
});
