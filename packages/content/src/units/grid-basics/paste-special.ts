import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const REGIONS = ["North", "South", "East", "West"];
const REVENUE = [2400, 1900, 2520, 2000];

const SALES: SheetSpec = {
    rows: 9,
    cols: 7,
    cells: {
        A1: "Region",
        B1: "Units",
        C1: "Price",
        D1: "Revenue",
        F1: "Region",
        G1: "Summary",
        A2: "North",
        B2: 120,
        C2: 20,
        A3: "South",
        B3: 95,
        C3: 20,
        A4: "East",
        B4: 140,
        C4: 18,
        A5: "West",
        B5: 80,
        C5: 25,
        D2: "=B2*C2",
        D3: "=B3*C3",
        D4: "=B4*C4",
        D5: "=B5*C5",
        F2: "North",
        F3: "South",
        F4: "East",
        F5: "West",
        A8: "Across",
    },
    formats: Object.fromEntries(
        ["C", "D"].flatMap((c) => [2, 3, 4, 5].map((r) => [`${c}${String(r)}`, cur])),
    ),
    widths: { A: 80, D: 100, F: 80, G: 100 },
    locked: ["A1:D5", "F1:G1", "F2:F5", "A8"],
    headers: ["A1:D1", "F1:G1"],
    start: "D2",
};

const values: GuidedStep = {
    format: "guided",
    title: "Paste the values only",
    task: "Copy the revenue in `D2:D5` and paste it into `G2:G5` as plain numbers, so the summary doesn't depend on the working columns.",
    concept:
        "A normal paste copies the formulas, and their references move with them: `=B2*C2` pasted into `G2` becomes `=E2*F2`. Paste Special, then Values, pastes the numbers the formulas show instead.",
    keys: [["Paste Special", "Home, Paste, Paste Special"]],
    start: "D2",
    cells: ["G2", "G3", "G4", "G5"],
    hints: [
        "A normal paste brings the formulas, which then read the wrong cells.",
        "Copy `D2:D5`, select `G2` and choose Paste Special, then Values.",
        "`G2:G5` should hold 2400, 1900, 2520 and 2000 as numbers.",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2:G5",
            expect: REVENUE,
            constant: true,
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Copy `D2:D5`, then paste the values into `G2`.",
                },
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "A normal paste moves the formula's references. Use Paste Special, then Values.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "A normal paste moves the formula's references. Use Paste Special, then Values.",
                },
            },
        },
    ],
    pass: {
        lead: "The summary holds numbers.",
        detail: "Select `G2` and the formula bar shows 2400, with no formula behind it.",
    },
    solution: REVENUE.map((n, i) => ({
        do: "enter" as const,
        cell: `G${String(i + 2)}`,
        text: String(n),
    })),
};

const formats: GuidedStep = {
    format: "guided",
    title: "Paste the look",
    task: "The pasted numbers lost their currency format. Give `G2:G5` the same format as the revenue column.",
    concept:
        "Paste Special, then Formats copies how cells look (number format, bold, borders) and leaves their values alone. The currency shortcut gets the same result here.",
    keys: [
        ["Paste Special", "Home, Paste, Paste Special"],
        ["Currency format", "[[currency]]"],
    ],
    sheet: "keep",
    start: "G2",
    cells: ["G2", "G3", "G4", "G5"],
    hints: [
        "Copy the formats from `D2:D5`, or apply currency to `G2:G5` directly.",
        "Copy `D2:D5`, select `G2` and choose Paste Special, then Formats.",
        "Select `G2:G5` and press [[currency]].",
    ],
    checks: [
        {
            kind: "format",
            cells: "G2:G5",
            number: "currency",
            messages: {
                format: {
                    lead: "{cell} isn't shown as currency yet.",
                    detail: "Paste the formats from `D2:D5`, or press [[currency]].",
                },
            },
        },
    ],
    pass: { lead: "$2,400.00, $1,900.00, $2,520.00 and $2,000.00." },
    solution: [
        { do: "select", range: "G2:G5" },
        { do: "keys", shortcut: "currency" },
    ],
};

const transpose: GuidedStep = {
    format: "guided",
    title: "Turn a column into a row",
    task: "Your manager wants the regions across a row. Paste `A2:A5` into `B8:E8`, turned on its side.",
    concept:
        "Paste Special has a Transpose box. Tick it and a column pastes as a row, or a row as a column.",
    keys: [["Paste Special", "Home, Paste, Paste Special"]],
    sheet: "keep",
    start: "A2",
    cells: ["B8", "C8", "D8", "E8"],
    hints: [
        "Copy the column, then look for Transpose in Paste Special.",
        "Copy `A2:A5`, select `B8`, open Paste Special and tick Transpose.",
        "`B8:E8` should read North, South, East and West.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B8:E8",
            expect: REGIONS,
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Copy `A2:A5`, select `B8` and paste with Transpose ticked.",
                },
                wrong: { lead: "{cell} shows {value}.", detail: "It should read {expected}." },
            },
        },
    ],
    pass: { lead: "The regions run across row 8." },
    solution: REGIONS.map((r, i) => ({
        do: "enter" as const,
        cell: `${"BCDE"[i] ?? "B"}8`,
        text: r,
    })),
};

const multiply: PredictStep = {
    format: "predict",
    title: "Paste with arithmetic",
    task: "Prices are going up 10%. You type 1.1 in a spare cell, copy it, select `C2:C5` and use Paste Special with Multiply ticked.",
    sheet: "keep",
    start: "C2",
    question: "What does North's price of $20.00 in `C2` become?",
    options: ["$22.00", "$21.10", "$1.10", "$20.00"],
    answer: 0,
    reveal: [
        ["C2", "22"],
        ["C3", "22"],
        ["C4", "19.8"],
        ["C5", "27.5"],
    ],
    explain:
        "Multiply multiplies every selected cell by the copied value and leaves plain numbers: $20.00 times 1.1 is $22.00. The revenue in column D follows, because its formulas read the prices.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "paste-special",
    title: "Paste Special",
    description: "Paste values, formats or a transposed copy.",
    level: "core",
    minutes: 6,
    icon: "clipboard-paste",
    access: "free",
    format: "guided",
    sheet: SALES,
    steps: [values, formats, transpose, multiply],
});
