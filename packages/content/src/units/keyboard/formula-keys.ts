import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const COMMISSION: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: {
        A1: "Region",
        B1: "Sales",
        C1: "Commission",
        E1: "Rate",
        F1: 0.05,
        A2: "North",
        B2: 48200,
        A3: "South",
        B3: 39750,
        A4: "East",
        B4: 52100,
        A5: "West",
        B5: 44600,
        A6: "Total",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [`${c}${String(r)}`, cur])),
        ),
        F1: { number: "percent" },
        A6: { bold: true },
    },
    widths: { A: 90, B: 110, C: 110 },
    locked: ["A1:C1", "E1:F1", "A2:B5", "A6"],
    headers: ["A1:C1", "E1"],
    start: "B6",
};

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Formula keys",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "[[autoSum]] writes a SUM of the numbers above the active cell. [[edit]] opens a formula to change it, and [[cycleRef]] then steps the reference at the cursor through `$F$1`, `F$1`, `$F1` and `F1`. On a Mac the browser keeps the AutoSum and $ keys for its tabs, so those two are listed for reference: practise them in Excel.",
    items: ["sum", "lock", "edit"],
    layout: "split",
});

const autoSum: GuidedStep = {
    format: "guided",
    title: "AutoSum",
    task: "Total the sales in `B6` with [[autoSum]].",
    concept:
        "AutoSum guesses the range from the numbers above and leaves the formula open, so you can check it before pressing Enter. On a Mac, where the browser keeps the AutoSum keys for its tabs, type the SUM yourself.",
    keys: [
        ["AutoSum", "[[autoSum]]"],
        ["Keep the formula", "Enter"],
    ],
    sheet: COMMISSION,
    start: "B6",
    cells: ["B6"],
    hints: [
        "Select `B6`, the cell under the numbers.",
        "Press [[autoSum]] and check the range covers `B2:B5`.",
        "With `B6` selected, press [[autoSum]], then Enter.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B6",
            expect: { formula: "=SUM(B2:B5)" },
            formula: true,
            changes: [{ set: { B3: 41000 }, label: "South's sales changed to $41,000.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should add the four regions, `B2:B5`.",
                },
            },
        },
    ],
    pass: { lead: "Sales come to $184,650.00." },
    solution: [
        { do: "select", range: "B6" },
        { do: "keys", shortcut: "autoSum" },
        { do: "press", key: "Enter" },
    ],
};

const lockRate: GuidedStep = {
    format: "guided",
    title: "Lock the rate with a key",
    task: "In `C2`, multiply North's sales by the rate in `F1`. Lock `F1` with [[cycleRef]], then fill down to `C5`.",
    concept:
        "Type `=B2*F1`, leave the cursor on `F1` and press [[cycleRef]] once. It becomes `$F$1`, so every copy keeps reading the rate. On a Mac, where the browser keeps that key for its tabs, type the $ signs yourself.",
    keys: [
        ["Cycle $ signs on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "The rate reference has to stay on `F1` when the formula is filled.",
        "Type `=B2*F1` and press [[cycleRef]] before Enter.",
        "`=B2*$F$1` in `C2`, then select `C2:C5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=B2*$F$1" },
            formula: true,
            changes: [{ set: { F1: 0.06 }, label: "the rate changed to 6%" }],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Fill the formula from `C2` down to `C5` with [[fillDown]].",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "If it reads an empty cell below `F1`, the rate reference moved when you filled. Lock it with [[cycleRef]].",
                },
            },
        },
        {
            kind: "formula",
            cells: "C2:C5",
            refs: [{ ref: "F1", style: "absolute" }],
            messages: {
                reference: {
                    lead: "{cell} reads the rate without both $ signs.",
                    detail: "Put the cursor on `F1` and press [[cycleRef]] until it reads `$F$1`.",
                },
            },
        },
    ],
    pass: {
        lead: "North earns $2,410.00 in commission.",
        detail: "Change the rate in `F1` and all four follow it.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=B2*$F$1" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "formula-keys",
    title: "Formula keys",
    description: "Total a column and lock a reference from the keyboard.",
    level: "core",
    minutes: 6,
    icon: "square-function",
    access: "pro",
    format: "drill",
    steps: [drill, autoSum, lockRate],
});
