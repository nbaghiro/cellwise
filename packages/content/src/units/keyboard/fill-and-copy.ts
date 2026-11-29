import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** A week of shift hours with the first total of each kind already written. */
const HOURS: SheetSpec = {
    rows: 7,
    cols: 5,
    cells: {
        A1: "Name",
        B1: "Mon",
        C1: "Tue",
        D1: "Wed",
        E1: "Total",
        A2: "Amira",
        B2: 7.5,
        C2: 8,
        D2: 6,
        E2: "=SUM(B2:D2)",
        A3: "Ben",
        B3: 6,
        C3: 7.5,
        D3: 8,
        A4: "Carla",
        B4: 8,
        C4: 4,
        D4: 7.5,
        A5: "Dev",
        B5: 5,
        C5: 8,
        D5: 8,
        A6: "Total",
        B6: "=SUM(B2:B5)",
    },
    formats: { A6: { bold: true }, E1: { bold: true } },
    locked: ["A1:E1", "A2:D5", "E2", "A6:B6"],
    headers: ["A1:E1"],
    start: "E2",
};

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Fill and copy keys",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "[[fillDown]] fills down and [[fillRight]] fills right. Each copies the first cell of the selection into the rest of it, and the references in a formula move with each copy.",
    items: ["fill", "right"],
    layout: "split",
});

const down: GuidedStep = {
    format: "guided",
    title: "Fill a total down",
    task: "`E2` adds Amira's hours. Copy it down to `E5` without the mouse.",
    concept:
        "Select from the formula down to the last row, then press [[fillDown]]. `E3` gets `=SUM(B3:D3)`, one row lower.",
    keys: [
        ["Extend the selection", "Shift+↓"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: HOURS,
    start: "E2",
    cells: ["E3", "E4", "E5"],
    hints: [
        "Start on `E2`, the cell with the formula.",
        "Hold Shift and press ↓ three times to select `E2:E5`.",
        "Select `E2:E5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "E3:E5",
            expect: { formula: "=SUM(B3:D3)" },
            formula: true,
            changes: [{ set: { C4: 8 }, label: "Carla's Tuesday changed to 8 hours" }],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Select `E2:E5` so the selection starts on the formula, then press [[fillDown]].",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Each row should add its own three days.",
                },
            },
        },
    ],
    pass: { lead: "Four totals from one formula." },
    solution: [
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const across: GuidedStep = {
    format: "guided",
    title: "Fill a total across",
    task: "`B6` totals Monday. Copy it right to `E6`.",
    concept:
        "[[fillRight]] works the same way across a row: the column letters move by one in each copy.",
    keys: [
        ["Extend the selection", "Shift+→"],
        ["Fill right", "[[fillRight]]"],
    ],
    sheet: "keep",
    start: "B6",
    cells: ["C6", "D6", "E6"],
    hints: [
        "Start on `B6`, the cell with the formula.",
        "Hold Shift and press → three times to select `B6:E6`.",
        "Select `B6:E6` and press [[fillRight]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C6:E6",
            expect: { formula: "=SUM(C2:C5)" },
            formula: true,
            changes: [{ set: { D2: 8 }, label: "Amira's Wednesday changed to 8 hours" }],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Select `B6:E6` so the selection starts on the formula, then press [[fillRight]].",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Each column should add the four rows above it.",
                },
            },
        },
    ],
    pass: {
        lead: "The week comes to 83.5 hours.",
        detail: "`E6` adds the totals in column `E`, which match the daily totals beside it.",
    },
    solution: [
        { do: "select", range: "B6:E6" },
        { do: "keys", shortcut: "fillRight" },
    ],
};

export default defineExercise({
    slug: "fill-and-copy",
    title: "Fill and copy",
    description: "Copy formulas down and across with two keys.",
    level: "starter",
    minutes: 5,
    icon: "copy",
    access: "pro",
    format: "drill",
    steps: [drill, down, across],
});
