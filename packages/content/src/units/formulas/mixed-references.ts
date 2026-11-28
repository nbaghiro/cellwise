import type { ConceptStep } from "@cellwise/exercises/formats/concept";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);

/** List prices down column A, discounts across row 1, and the grid of sale prices to fill. */
const DISCOUNTS: SheetSpec = {
    rows: 7,
    cols: 5,
    cells: {
        A1: "Price",
        B1: 0.05,
        C1: 0.1,
        D1: 0.15,
        E1: 0.2,
        A2: 20,
        A3: 45,
        A4: 80,
        A5: 120,
        A6: 250,
    },
    formats: {
        ...Object.fromEntries(["B1", "C1", "D1", "E1"].map((a) => [a, pct])),
        ...Object.fromEntries(
            ["A", "B", "C", "D", "E"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [c + R(r), cur])),
        ),
    },
    widths: { A: 90 },
    locked: ["A1:E1", "A2:A6"],
    headers: ["A1:E1", "A2:A6"],
    start: "B2",
};

const forms: ConceptStep = {
    format: "concept",
    illus: "refs",
    title: "Lock only what should stay",
    idea: "A **$** before the column letter keeps the column when you fill across. A **$** before the row number keeps the row when you fill down. `$A2` and `B$1` lock one part each.",
    task: "Cycle through the four forms on the right and see where each copy points.",
};

const acrossRow: GuidedStep = {
    format: "guided",
    title: "Fill across one row",
    task: "In `B2`, work out the $20.00 price with the 5% discount off. Then fill it right to `E2`.",
    concept:
        "The sale price is the price times `1-B1`. Filling right moves the column letters, so lock the column of the price with `$A2` and let `B1` move to `C1`, `D1` and `E1`.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill right", "[[fillRight]]"],
    ],
    start: "B2",
    cells: ["B2", "C2", "D2", "E2"],
    hints: [
        "Every copy should read the price in column `A`, and the discount above it.",
        "Type `=$A2*(1-B1)` in `B2`, then select `B2:E2`.",
        "`=$A2*(1-B1)` in `B2`, then select `B2:E2` and press [[fillRight]].",
    ],
    checks: [
        {
            kind: "formula",
            cells: "B2:E2",
            refs: [{ ref: "A2", style: "column" }],
            messages: {
                reference: {
                    lead: "{cell} reads {ref}.",
                    detail: "Write the price as `$A2`: the column stays on `A` and the row can still move later.",
                },
            },
        },
        {
            kind: "value",
            cells: "B2:E2",
            expect: { formula: "=$A2*(1-B$1)" },
            formula: true,
            changes: [{ set: { A2: 100 }, label: "the price in A2 changed to $100.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}: the price in column `A` times one minus the discount above.",
                },
            },
        },
    ],
    pass: {
        lead: "$19.00, $18.00, $17.00 and $16.00.",
        detail: "Each copy kept column `A` and read its own discount.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "=$A2*(1-B1)" },
        { do: "select", range: "B2:E2" },
        { do: "keys", shortcut: "fillRight" },
    ],
};

const wholeTable: GuidedStep = {
    format: "guided",
    title: "Fill the whole table",
    task: "Fill the formula down to row 6, so `B2:E6` holds every sale price. Fix `B2` first if the copies would read the wrong discount.",
    concept:
        "Filling down moves the row numbers, so `B1` would slide to `B2`, `B3` and so on. `B$1` keeps the row on the discounts. Edit `B2`, fill it right again, then fill the whole block down.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill right", "[[fillRight]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "B2",
    cells: ["B3", "C4", "D5", "E6"],
    hints: [
        "The discounts are all in row 1. Which part of `B1` must not move when you fill down?",
        "Change `B2` to `=$A2*(1-B$1)` and fill it right to `E2`. Then select `B2:E6`.",
        "`=$A2*(1-B$1)` in `B2`, fill right to `E2`, then select `B2:E6` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "formula",
            cells: "B2:E6",
            refs: [
                { ref: "A2", style: "column" },
                { ref: "B1", style: "row" },
            ],
        },
        {
            kind: "value",
            cells: "B2:E6",
            expect: { formula: "=$A2*(1-B$1)" },
            formula: true,
            changes: [
                { set: { D1: 0.5 }, label: "the discount in D1 changed to 50%" },
                { set: { A5: 200 }, label: "the price in A5 changed to $200.00" },
            ],
        },
    ],
    pass: {
        lead: "Twenty prices from one formula.",
        detail: "`$A2` kept the column and `B$1` kept the row, so every copy reads its own price and discount.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "=$A2*(1-B$1)" },
        { do: "select", range: "B2:E2" },
        { do: "keys", shortcut: "fillRight" },
        { do: "select", range: "B2:E6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "mixed-references",
    title: "Mixed references",
    description: "Lock only the row or only the column.",
    level: "core",
    minutes: 7,
    icon: "crosshair",
    access: "pro",
    format: "guided",
    sheet: DISCOUNTS,
    steps: [forms, acrossRow, wholeTable],
});
