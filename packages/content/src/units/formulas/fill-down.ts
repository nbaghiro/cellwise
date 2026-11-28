import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const SALES: SheetSpec = {
    rows: 7,
    cols: 5,
    cells: {
        A1: "Product",
        B1: "Jan",
        C1: "Feb",
        D1: "Mar",
        E1: "Quarter",
        A2: "Coffee",
        B2: 4200,
        C2: 3900,
        D2: 4650,
        A3: "Tea",
        B3: 1250,
        C3: 1380,
        D3: 1190,
        A4: "Pastries",
        B4: 2810,
        C4: 2640,
        D4: 3020,
        A5: "Sandwiches",
        B5: 3360,
        C5: 3105,
        D5: 3540,
        A6: "Total",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "D", "E"].flatMap((c) =>
                [2, 3, 4, 5, 6].map((r) => [`${c}${String(r)}`, cur]),
            ),
        ),
        A6: { bold: true },
    },
    widths: { A: 110, E: 100 },
    locked: ["A1:E1", "A2:D5", "A6"],
    headers: ["A1:E1"],
    start: "E2",
};

const oneRow: GuidedStep = {
    format: "guided",
    title: "Total one product",
    task: "In `E2`, add up Coffee's three months.",
    concept:
        "`=SUM(B2:D2)` adds every cell from `B2` to `D2`. `=B2+C2+D2` works too, but SUM keeps working when the range gets longer.",
    start: "E2",
    cells: ["E2"],
    hints: [
        "Add the three cells to the left of `E2`.",
        "Type `=SUM(` and drag across `B2:D2`, or type the range.",
        "`=SUM(B2:D2)` in `E2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2",
            expect: { formula: "=SUM(B2:D2)" },
            formula: true,
            changes: [{ set: { C2: 4000 }, label: "February's coffee sales changed to $4,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should add `B2`, `C2` and `D2`, which is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Coffee: $12,750.00 for the quarter." },
    solution: [{ do: "enter", cell: "E2", text: "=SUM(B2:D2)" }],
};

const down: GuidedStep = {
    format: "guided",
    title: "Fill it down",
    task: "Copy the formula in `E2` down to `E5` without typing it again.",
    concept:
        "Select `E2:E5`, then press [[fillDown]]. Each copy's references move down with it, so `E3` adds `B3:D3`.",
    keys: [
        ["Extend the selection", "Shift+↓"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "E2",
    cells: ["E3", "E4", "E5"],
    hints: [
        "Select the cell with the formula and the empty cells below it.",
        "With `E2` selected, hold Shift and press ↓ three times.",
        "Select `E2:E5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "E3:E5",
            expect: { formula: "=SUM(B3:D3)" },
            formula: true,
            changes: [{ set: { B4: 3000 }, label: "January's pastry sales changed to $3,000.00" }],
            messages: {
                empty: {
                    lead: "{cell} has no formula yet.",
                    detail: "Select `E2:E5` and press [[fillDown]].",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Each row should add its own three months.",
                },
            },
        },
    ],
    pass: {
        lead: "Four totals from one formula.",
        detail: "Select `E4` and read the formula bar: it adds `B4:D4`.",
    },
    solution: [
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const across: GuidedStep = {
    format: "guided",
    title: "Fill a total across",
    task: "In `B6`, total January. Then fill it right to `E6`.",
    concept:
        "[[fillRight]] fills right the same way: select `B6:E6` and the columns in each copy move one letter at a time.",
    keys: [
        ["Extend the selection", "Shift+→"],
        ["Fill right", "[[fillRight]]"],
    ],
    sheet: "keep",
    start: "B6",
    cells: ["B6", "C6", "D6", "E6"],
    hints: [
        "Write the January total first, then select across to `E6`.",
        "`=SUM(B2:B5)` in `B6`. Then select `B6:E6`.",
        "`=SUM(B2:B5)` in `B6`, then select `B6:E6` and press [[fillRight]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B6:E6",
            expect: { formula: "=SUM(B2:B5)" },
            formula: true,
            changes: [{ set: { C3: 2000 }, label: "February's tea sales changed to $2,000.00" }],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Fill the formula from `B6` across to {cell} with [[fillRight]].",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Each column should add the four rows above it.",
                },
            },
        },
    ],
    pass: {
        lead: "The quarter comes to $35,045.00.",
        detail: "`E6` adds the totals in column `E`, which match the monthly totals beside it.",
    },
    solution: [
        { do: "enter", cell: "B6", text: "=SUM(B2:B5)" },
        { do: "select", range: "B6:E6" },
        { do: "keys", shortcut: "fillRight" },
    ],
};

export default defineExercise({
    slug: "fill-down",
    title: "Fill down",
    description: "Write one formula and copy it down a column.",
    level: "starter",
    minutes: 5,
    icon: "chevrons-down",
    access: "pro",
    format: "guided",
    sheet: SALES,
    steps: [oneRow, down, across],
});
