import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, column, rowsAt, rule } from "./rules";

const STOCK: readonly (readonly [string, string, number])[] = [
    ["Oat milk", "Dairy", 34],
    ["Whole milk", "Dairy", 12],
    ["Espresso beans", "Coffee", 8],
    ["Decaf beans", "Coffee", 51],
    ["Paper cups", "Packaging", 19],
    ["Lids", "Packaging", 27],
    ["Chai concentrate", "Tea", 5],
    ["Green tea", "Tea", 40],
    ["Croissants", "Bakery", 15],
    ["Muffins", "Bakery", 22],
    ["Cold brew", "Coffee", 9],
    ["Napkins", "Packaging", 60],
];

const SHELF: SheetSpec = {
    rows: 14,
    cols: 8,
    cells: {
        A1: "Item",
        B1: "Category",
        C1: "In stock",
        D1: "Status",
        G1: "Alert below",
        H1: 20,
        ...rowsAt(STOCK),
    },
    widths: { A: 130, B: 100, G: 100 },
    locked: ["A1:D1", "A2:C13", "G1"],
    headers: ["A1:D1", "G1"],
    start: "D2",
};

const status: ChallengeStep = {
    format: "challenge",
    title: "Read the alert level",
    task: "In `D2:D13`, show **Reorder** when the stock is below the alert level in `H1`, and **OK** otherwise.",
    concept:
        "The alert level lives in one cell, so anyone can change it without touching a formula. The rule in the next step reads the same cell.",
    sheet: SHELF,
    start: "D2",
    cells: column("D", 2, 13),
    hints: [
        "Compare the stock in `C2` with `H1` inside an IF.",
        "Lock `H1` as `$H$1`, so it stays put when you fill down.",
        '`=IF(C2<$H$1,"Reorder","OK")` in `D2`, filled down to `D13`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D13",
            expect: { formula: '=IF(C2<$H$1,"Reorder","OK")' },
            formula: true,
            changes: [{ set: { H1: 10 }, label: "the alert level changed to 10" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read Reorder only when the stock is below `H1`.",
                },
            },
        },
    ],
    solutions: [
        '=IF(C2<$H$1,"Reorder","OK")',
        '=IF(C2>=$H$1,"OK","Reorder")',
        '=IF($H$1>C2,"Reorder","OK")',
    ],
    pass: { lead: "Six items need reordering." },
    solution: [
        { do: "enter", cell: "D2", text: '=IF(C2<$H$1,"Reorder","OK")' },
        { do: "select", range: "D2:D13" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const RULE_DONE: Message = {
    lead: "The same six items are highlighted.",
    detail: "The rule and the Status column both read `H1`, so they always agree.",
};

const readsInput: FormatStep = {
    format: "format",
    title: "A rule that reads the cell",
    task: "Highlight every stock level in `C2:C13` that's below `H1`. Type `=$H$1` in the rule box, not 20, so the highlight follows `H1`.",
    concept:
        "The rule box takes a cell reference as well as a number. A typed 20 stays 20 when `H1` changes.",
    sheet: "keep",
    start: "C2",
    compare: "C2:C13",
    target: {},
    targetRules: [rule({ range: "C2:C13", type: "cellIs", operator: "less", values: ["=$H$1"] })],
    checks: [
        {
            kind: "conditional",
            cells: "C2:C13",
            type: "cellIs",
            operator: "less",
            values: ["=$H$1"],
            messages: {
                missing: {
                    lead: "{range} has no rule yet.",
                    detail: "Select {range} and add a Less than rule.",
                },
                mismatch: {
                    lead: "The rule on {range} doesn't read `H1`.",
                    detail: "A typed 20 stays 20 when `H1` changes. Type `=$H$1` in the rule box instead.",
                },
            },
        },
    ],
    done: RULE_DONE,
    pass: RULE_DONE,
    solution: addRule("C2:C13", "less", "=$H$1"),
};

const lower: PredictStep = {
    format: "predict",
    title: "Lower the alert",
    task: "The manager wants fewer alerts and changes `H1` to 10.",
    sheet: "keep",
    start: "H1",
    question: "How many items would the rule highlight then?",
    answer: 3,
    reveal: [["H1", "10"]],
    explain:
        "Espresso beans (8), chai concentrate (5) and cold brew (9) are below 10. The rule didn't change, only the cell it reads, and the Status column follows too.",
    solution: [{ do: "type", text: "3" }],
};

export default defineExercise({
    slug: "a-rule-that-reads-an-input",
    title: "A rule that reads an input",
    description: "Keep the threshold in a cell, not inside the rule.",
    level: "stretch",
    minutes: 6,
    icon: "sliders-horizontal",
    access: "pro",
    format: "challenge",
    steps: [status, readsInput, lower],
});
