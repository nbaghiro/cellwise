import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { tableCells } from "./orders";

/** A launch checklist with a checkbox per task in column B. */
const CHECKLIST: SheetSpec = {
    rows: 9,
    cols: 5,
    cells: {
        ...tableCells(
            ["Task", "Done", "Status"],
            [
                ["Book the venue", true],
                ["Send invitations", true],
                ["Order catering", false],
                ["Print name badges", false],
                ["Confirm speakers", true],
                ["Test the projector", false],
                ["Share the agenda", false],
            ],
        ),
        D1: "Done",
        D2: "Share",
    },
    formats: { E2: { number: "percent" } },
    widths: { A: 150, B: 60, C: 80, D: 60, E: 70 },
    headers: ["A1:C1", "D1:D2"],
    locked: ["A1:C1", "A2:A8", "D1:D2"],
    start: "B5",
};

const tick: GuidedStep = {
    format: "guided",
    title: "Tick a box",
    task: "The name badges are printed. Tick the box for that task in `B5`.",
    concept:
        "Insert > Checkbox puts a box in each selected cell. A ticked box holds TRUE and an empty one FALSE, so formulas can read it. In Excel you tick one with Space. Here, type TRUE in the cell.",
    start: "B5",
    cells: ["B5"],
    hints: [
        "Print name badges is on row 5.",
        "A ticked checkbox holds TRUE.",
        "Select `B5` and type `TRUE`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B5",
            expect: true,
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "A ticked box holds TRUE.",
                },
            },
        },
    ],
    pass: { lead: "Four of seven tasks done." },
    solution: [{ do: "enter", cell: "B5", text: "TRUE" }],
};

const count: GuidedStep = {
    format: "guided",
    title: "Count the ticks",
    task: "In `E1`, count the ticked boxes in `B2:B8`.",
    concept: "`COUNTIF` can count a value of TRUE the same way it counts a word or a number.",
    sheet: "keep",
    start: "E1",
    cells: ["E1"],
    hints: [
        "Count the cells in `B2:B8` that hold TRUE.",
        "`COUNTIF(range, TRUE)` counts the ticked boxes.",
        "`=COUNTIF(B2:B8,TRUE)` in `E1`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E1",
            expect: { formula: "=COUNTIF(B2:B8,TRUE)" },
            formula: true,
            changes: [{ set: { B4: true }, label: "Order catering was ticked" }],
        },
    ],
    pass: { lead: "Four done.", detail: "Tick another box and `E1` goes up by one." },
    solution: [{ do: "enter", cell: "E1", text: "=COUNTIF(B2:B8,TRUE)" }],
};

const share: GuidedStep = {
    format: "guided",
    title: "How far along",
    task: "In `E2`, show the share of tasks done: the ticks in `E1` divided by the number of tasks in `A2:A8`.",
    sheet: "keep",
    start: "E2",
    cells: ["E2"],
    hints: [
        "`COUNTA` counts the tasks.",
        "Divide `E1` by `COUNTA(A2:A8)`.",
        "`=E1/COUNTA(A2:A8)` in `E2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2",
            expect: { formula: "=E1/COUNTA(A2:A8)" },
            formula: true,
            tolerance: 0.0005,
            changes: [{ set: { B7: true }, label: "Test the projector was ticked" }],
        },
    ],
    pass: { lead: "57% of the checklist is done." },
    solution: [{ do: "enter", cell: "E2", text: "=E1/COUNTA(A2:A8)" }],
};

const status: GuidedStep = {
    format: "guided",
    title: "A status from the box",
    task: "In `C2:C8`, show **Done** when the box is ticked and **To do** when it isn't.",
    concept:
        "The box already holds TRUE or FALSE, so it can be the whole test: `IF(B2, ...)`. There's no need to write `B2=TRUE`.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7", "C8"],
    hints: [
        "IF takes the box as its test.",
        '`=IF(B2,"Done","To do")`, then fill down.',
        '`=IF(B2,"Done","To do")` in `C2`, then select `C2:C8` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C8",
            expect: { formula: '=IF(B2,"Done","To do")' },
            formula: true,
            changes: [{ set: { B2: false }, label: "Book the venue was unticked" }],
        },
    ],
    pass: {
        lead: "Every task shows its status.",
        detail: "Tick or untick a box and its status follows.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=IF(B2,"Done","To do")' },
        { do: "select", range: "C2:C8" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "checkboxes",
    title: "Checkboxes",
    description: "Tick boxes in cells that formulas can count.",
    level: "core",
    minutes: 6,
    icon: "clipboard-check",
    access: "pro",
    format: "guided",
    sheet: CHECKLIST,
    steps: [tick, count, share, status],
});
