import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5, 6];
const R = (row: number) => String(row);

const ORDER: Readonly<Record<string, CellInput>> = {
    A1: "Item",
    B1: "Price",
    C1: "Qty",
    D1: "Subtotal",
    E1: "Tax",
    F1: "Tax rate",
    G1: 0.08,
    A2: "Notebook",
    B2: 4.5,
    C2: 12,
    A3: "Pens",
    B3: 1.2,
    C3: 40,
    A4: "Stapler",
    B4: 8,
    C4: 3,
    A5: "Folders",
    B5: 2.75,
    C5: 20,
    A6: "Tape",
    B6: 3.1,
    C6: 15,
    A7: "Total",
};

/** The order sheet the reference's "Lock it with $" lesson builds on. */
const ORDER_SHEET: SheetSpec = {
    rows: 8,
    cols: 7,
    cells: ORDER,
    formats: {
        ...Object.fromEntries(["B", "D", "E"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
        E7: cur,
        A7: { bold: true },
        G1: { number: "percent" },
    },
    widths: { A: 110, F: 84, G: 72 },
    locked: ["A1:G1", "A2:A7", "B2:C6"],
    headers: ["A1:F1"],
    start: "D2",
};

const subtotal: GuidedStep = {
    format: "guided",
    title: "Subtotal for one row",
    start: "D2",
    cells: ["D2"],
    task: "In `D2`, multiply the price by the quantity.",
    concept:
        "A formula starts with **=**. Type `=`, then click `B2`, type `*` and click `C2`. Each reference gets its own colour so you can see what the formula reads.",
    keys: [
        ["Start a formula", "="],
        ["Confirm and move down", "Enter"],
        ["Edit the cell again", "[[edit]]"],
    ],
    hints: [
        "Select `D2` and type an equals sign.",
        "Type `=B2*C2`, or click the cells instead of typing their addresses.",
        "`=B2*C2`, then Enter.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2",
            expect: { formula: "=B2*C2" },
            formula: true,
            changes: [{ set: { B2: 7 }, label: "the price in B2 changed to $7.00" }],
            messages: {
                empty: {
                    lead: "`D2` is still empty.",
                    detail: "Select it and type `=` to start a formula.",
                },
                typed: {
                    lead: "`D2` holds a typed number.",
                    detail: "If the price changes it won't update. Write a formula that reads `B2` and `C2`.",
                },
                wrong: {
                    lead: "`D2` shows {value}.",
                    detail: "Multiply the price in `B2` by the quantity in `C2`.",
                },
            },
        },
    ],
    pass: { lead: "Right: $54.00.", detail: "Change the price in `B2` and `D2` follows it." },
    solution: [{ do: "enter", cell: "D2", text: "=B2*C2" }],
};

const fill: GuidedStep = {
    format: "guided",
    title: "Fill it down",
    sheet: "keep",
    start: "D2",
    cells: ["D3", "D4", "D5", "D6"],
    task: "Copy the formula from `D2` down to `D6` without retyping it.",
    concept:
        "Select `D2:D6` with **Shift+↓**, then press [[fillDown]] to fill down. Excel moves each reference down one row as it copies, so `D3` reads `B3*C3`.",
    keys: [
        ["Extend the selection", "Shift+↓"],
        ["Fill down", "[[fillDown]]"],
    ],
    hints: [
        "You don't need to type anything. Select the range first.",
        "With `D2` selected, hold Shift and press ↓ four times, then press [[fillDown]].",
        "Select `D2:D6` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "D3:D6",
            expect: { formula: "=B3*C3" },
            formula: true,
            messages: {
                empty: {
                    lead: "{cell} has no formula yet.",
                    detail: "Select `D2:D6` with Shift+↓ and press [[fillDown]].",
                },
                typed: {
                    lead: "{cell} has no formula yet.",
                    detail: "Select `D2:D6` with Shift+↓ and press [[fillDown]].",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be price times quantity for its row.",
                },
            },
        },
    ],
    pass: {
        lead: "Five subtotals from one formula.",
        detail: "Select `D4` and look at the formula bar: the references moved to row 4.",
    },
    solution: [
        { do: "select", range: "D2:D6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const subtotals = Object.fromEntries(rows.map((r) => [`D${R(r)}`, `=B${R(r)}*C${R(r)}`]));

const slide: PredictStep = {
    format: "predict",
    title: "What happens to G1?",
    task: "Before you write the tax formula, predict what goes wrong with the obvious version.",
    sheet: {
        rows: 6,
        cols: 7,
        cells: {
            ...Object.fromEntries(Object.entries(ORDER).filter(([a]) => /^[A-G][1-5]$/.test(a))),
            D2: "=B2*C2",
            D3: "=B3*C3",
            D4: "=B4*C4",
            D5: "=B5*C5",
            E2: "=D2*G1",
        },
        formats: {
            G1: { number: "percent" },
            ...Object.fromEntries(
                ["B", "D", "E"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), cur])),
            ),
        },
        widths: { A: 100, F: 80, G: 64 },
        headers: ["A1:F1"],
        start: "E2",
    },
    question: "`E2` holds `=D2*G1`. You fill it down to `E4`. What formula ends up in `E4`?",
    options: ["=D4*G1", "=D4*G3", "=D2*G1", "=D4*G4"],
    answer: 1,
    reveal: [
        ["E3", "=D3*G2"],
        ["E4", "=D4*G3"],
        ["E5", "=D5*G4"],
    ],
    showFormulas: true,
    explain:
        "Both references move down two rows, so `G1` becomes `G3`. `G3` is empty, which is why the tax shows $0.00.",
    solution: [{ do: "press", key: "2" }],
};

const lock: GuidedStep = {
    format: "guided",
    title: "Lock the tax rate",
    sheet: { ...ORDER_SHEET, cells: { ...ORDER, ...subtotals }, start: "E2" },
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6"],
    task: "In `E2`, multiply the subtotal by the tax rate in `G1`. Then fill it down to `E6`.",
    concept:
        "When you fill down, `G1` would slide to `G2`, `G3` and so on. A **$** stops that: `$G$1` always means `G1`. While editing, put the cursor on the reference and press [[cycleRef]] to add the dollar signs.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    hints: [
        "The rate is in one cell. Every row should read that same cell.",
        "Type `=D2*G1`, then press [[cycleRef]] so it reads `$G$1`, then fill down.",
        "`=D2*$G$1` in `E2`, then select `E2:E6` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "formula",
            cells: "E2:E6",
            noNumbers: [0.08],
            refs: [{ ref: "G1", style: "absolute" }],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Start with `=D2*` and point at `G1`, then fill down.",
                },
                constant: {
                    lead: "{cell} has 0.08 typed into the formula.",
                    detail: "If the rate changes, every row needs editing. Point at `$G$1` instead.",
                },
            },
        },
        {
            kind: "value",
            cells: "E2:E6",
            expect: { formula: "=D2*$G$1" },
            formula: true,
            changes: [{ set: { G1: 0.1 }, label: "the rate in G1 changed to 10%" }],
            messages: {
                stale: {
                    lead: "Almost.",
                    detail: "The numbers are right, but the formula doesn't follow `G1` when the rate changes.",
                },
            },
        },
    ],
    pass: {
        lead: "Every row reads `$G$1`.",
        detail: "Change the rate and all five tax cells follow.",
    },
    solution: [
        { do: "enter", cell: "E2", text: "=D2*$G$1" },
        { do: "select", range: "E2:E6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const total: GuidedStep = {
    format: "guided",
    title: "Total the tax",
    sheet: "keep",
    start: "E7",
    cells: ["E7"],
    task: "In `E7`, add up the tax column.",
    concept:
        "[[autoSum]] is AutoSum. It guesses the range above the cell and writes `=SUM(E2:E6)` for you. Check the coloured range, then press Enter.",
    keys: [
        ["AutoSum", "[[autoSum]]"],
        ["Confirm", "Enter"],
    ],
    hints: [
        "There's a shortcut that writes the SUM for you.",
        "Select `E7` and press [[autoSum]], then Enter.",
        "`=SUM(E2:E6)` in `E7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E7",
            expect: { formula: "=SUM(E2:E6)" },
            formula: true,
            messages: {
                empty: {
                    lead: "`E7` needs a formula.",
                    detail: "Select it and press [[autoSum]].",
                },
                typed: {
                    lead: "`E7` needs a formula.",
                    detail: "Select it and press [[autoSum]].",
                },
                wrong: {
                    lead: "`E7` shows {value}.",
                    detail: "The range should cover `E2` to `E6`.",
                },
            },
        },
    ],
    pass: { lead: "Total tax: $18.20.", detail: "That's the exercise." },
    solution: [
        { do: "select", range: "E7" },
        { do: "keys", shortcut: "autoSum" },
        { do: "press", key: "Enter" },
    ],
};

export default defineExercise({
    slug: "lock-it-with-dollar",
    title: "Lock it with $",
    description: "Keep one reference fixed while the rest move.",
    level: "starter",
    minutes: 6,
    icon: "lock",
    access: "pro",
    format: "guided",
    sheet: ORDER_SHEET,
    steps: [subtotal, fill, slide, lock, total],
});
