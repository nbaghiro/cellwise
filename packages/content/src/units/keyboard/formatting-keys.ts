import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const PRODUCTS: SheetSpec = {
    rows: 6,
    cols: 5,
    cells: {
        A1: "Product",
        B1: "Price",
        C1: "Units",
        D1: "Revenue",
        E1: "Margin",
        A2: "Desk lamp",
        B2: 34.5,
        C2: 1240,
        D2: "=B2*C2",
        E2: 0.32,
        A3: "Notebook",
        B3: 6.25,
        C3: 5310,
        D3: "=B3*C3",
        E3: 0.48,
        A4: "Desk mat",
        B4: 21,
        C4: 860,
        D4: "=B4*C4",
        E4: 0.41,
        A5: "Pen set",
        B5: 12.75,
        C5: 2075,
        D5: "=B5*C5",
        E5: 0.36,
    },
    widths: { A: 110, D: 110 },
    start: "A1",
};

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Keys for number formats",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "Formatting keys change how a number looks, never the number itself. They act on every selected cell, so select first and press once.",
    items: ["bold", "cur", "pct", "num"],
    layout: "split",
});

const headersAndMoney: GuidedStep = {
    format: "guided",
    title: "Headers and money",
    task: "Bold the headers in `A1:E1`. Then show the prices and the revenue as currency.",
    keys: [
        ["Extend the selection", "Shift+→ or Shift+↓"],
        ["Bold", "[[bold]]"],
        ["Currency format", "[[currency]]"],
    ],
    sheet: PRODUCTS,
    start: "A1",
    cells: ["A1", "B1", "C1", "D1", "E1", "B2", "B3", "B4", "B5", "D2", "D3", "D4", "D5"],
    hints: [
        "Three selections: the header row, the prices in column `B` and the revenue in column `D`.",
        "From `A1`, Shift+→ four times selects the headers. From `B2`, Shift+↓ three times selects the prices.",
        "Select `A1:E1` and press [[bold]]. Select `B2:B5`, then `D2:D5`, and press [[currency]] for each.",
    ],
    checks: [
        { kind: "format", cells: "A1:E1", bold: true },
        { kind: "format", cells: "B2:B5", number: "currency" },
        { kind: "format", cells: "D2:D5", number: "currency" },
    ],
    pass: { lead: "Headers stand out and the money reads as money." },
    solution: [
        { do: "select", range: "A1:E1" },
        { do: "keys", shortcut: "bold" },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "currency" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "currency" },
    ],
};

const unitsAndMargin: GuidedStep = {
    format: "guided",
    title: "Units and margins",
    task: "Show the units with a thousands separator and the margins as percentages.",
    concept:
        "[[number]] adds thousands separators and two decimal places. [[percent]] multiplies the display by 100, so 0.32 shows as 32%.",
    keys: [
        ["Number format", "[[number]]"],
        ["Percent format", "[[percent]]"],
    ],
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "E2", "E3", "E4", "E5"],
    hints: [
        "Units are in column `C` and margins in column `E`.",
        "Select `C2:C5` for the units and `E2:E5` for the margins.",
        "Select `C2:C5` and press [[number]], then select `E2:E5` and press [[percent]].",
    ],
    checks: [
        { kind: "format", cells: "C2:C5", number: "number" },
        { kind: "format", cells: "E2:E5", number: "percent" },
    ],
    pass: { lead: "Notebooks sold 5,310 at a 48% margin." },
    solution: [
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "number" },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "percent" },
    ],
};

export default defineExercise({
    slug: "formatting-keys",
    title: "Formatting keys",
    description: "Bold, currency, percent and number formats from the keyboard.",
    level: "starter",
    minutes: 6,
    icon: "bold",
    access: "pro",
    format: "drill",
    steps: [drill, headersAndMoney, unitsAndMargin],
});
