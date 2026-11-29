import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

/** A price list where each item comes in sizes, so the item alone doesn't pick one row. */
const LIST: SheetSpec = {
    rows: 8,
    cols: 10,
    cells: {
        A1: "Item",
        B1: "Size",
        C1: "Price",
        A2: "Tee",
        B2: "S",
        C2: 12,
        A3: "Tee",
        B3: "M",
        C3: 12,
        A4: "Tee",
        B4: "L",
        C4: 14,
        A5: "Hoodie",
        B5: "S",
        C5: 30,
        A6: "Hoodie",
        B6: "M",
        C6: 32,
        A7: "Hoodie",
        B7: "L",
        C7: 34,
        E1: "Item",
        F1: "Hoodie",
        E2: "Size",
        F2: "M",
        E3: "Price",
        H1: "Item",
        I1: "Size",
        J1: "Price",
        H2: "Tee",
        I2: "L",
        H3: "Hoodie",
        I3: "S",
        H4: "Hoodie",
        I4: "L",
    },
    formats: Object.fromEntries(
        ["C2", "C3", "C4", "C5", "C6", "C7", "F3", "J2", "J3", "J4"].map((a) => [a, cur]),
    ),
    widths: { A: 80, E: 70, H: 80 },
    headers: ["A1:C1", "E1:E3", "H1:J1"],
    locked: ["A1:C7", "E1:E3", "H1:J1", "H2:I4"],
    start: "F3",
};

const why: ChoiceStep = {
    format: "choice",
    title: "One condition isn't enough",
    cols: 1,
    task: "You want the price of the item in `F1` in the size in `F2`.",
    question: "What does `=XLOOKUP(F1, A2:A7, C2:C7)` return for a medium hoodie?",
    options: [
        {
            label: "$30.00, the price of the first hoodie in the list",
            why: "Right. XLOOKUP returns the first match for Hoodie, which is the small one.",
        },
        {
            label: "$32.00, the medium hoodie's price",
            why: "The formula never looks at the size in `F2`, so it can't tell the sizes apart.",
        },
        {
            label: "#N/A, because Hoodie appears more than once",
            why: "Repeats don't cause an error. XLOOKUP stops at the first match.",
        },
    ],
    answer: 0,
    explain:
        "To pick one row, the lookup has to test both columns. The next step asks you to write a lookup that does.",
    solution: [{ do: "press", key: "1" }],
};

const one: ChallengeStep = {
    format: "challenge",
    title: "Match the item and the size",
    task: "In `F3`, show the price for the item in `F1` and the size in `F2`. Use any method you like.",
    concept:
        "`(A2:A7=F1)*(B2:B7=F2)` gives 1 for the row where both are true and 0 elsewhere. Look up 1 in that, and you've matched on two conditions.",
    sheet: "keep",
    start: "F3",
    checks: [
        {
            kind: "value",
            cells: "F3",
            expect: { formula: "=XLOOKUP(1,(A2:A7=F1)*(B2:B7=F2),C2:C7)" },
            formula: true,
            changes: [
                {
                    set: { F2: "L" },
                    label: "the size changed to L",
                    tip: "The size has to come from `F2`.",
                },
                { set: { F1: "Tee", F2: "S" }, label: "the lookup changed to a small tee" },
                { set: { C6: 33 }, label: "the medium hoodie's price changed to $33.00" },
            ],
            messages: {
                typed: {
                    lead: "`F3` holds a typed value.",
                    detail: "Write a formula that reads `F1` and `F2`.",
                },
            },
        },
    ],
    cells: ["F3"],
    pass: {
        lead: "Solved, and it follows both conditions.",
        detail: "Compare your formula with the other solutions below.",
    },
    hints: [
        "Test the item column against `F1` and the size column against `F2`, and multiply the two tests.",
        "XLOOKUP can look for 1 in `(A2:A7=F1)*(B2:B7=F2)` and return from `C2:C7`.",
        "`=XLOOKUP(1, (A2:A7=F1)*(B2:B7=F2), C2:C7)`",
    ],
    solutions: [
        "=XLOOKUP(1,(A2:A7=F1)*(B2:B7=F2),C2:C7)",
        "=INDEX(C2:C7,MATCH(1,(A2:A7=F1)*(B2:B7=F2),0))",
        "=XLOOKUP(F1&F2,A2:A7&B2:B7,C2:C7)",
        "=SUMIFS(C2:C7,A2:A7,F1,B2:B7,F2)",
    ],
    solution: [{ do: "enter", cell: "F3", text: "=XLOOKUP(1,(A2:A7=F1)*(B2:B7=F2),C2:C7)" }],
};

const orders: ChallengeStep = {
    format: "challenge",
    title: "Price three orders",
    task: "Fill `J2:J4` with the price for each order's item and size. Write the formula once and fill it down.",
    sheet: "keep",
    start: "J2",
    checks: [
        {
            kind: "value",
            cells: "J2:J4",
            expect: { formula: "=XLOOKUP(1,($A$2:$A$7=H2)*($B$2:$B$7=I2),$C$2:$C$7)" },
            formula: true,
            changes: [
                { set: { I3: "M" }, label: "the second order changed to size M" },
                {
                    set: { A2: "Hoodie", C2: 30, A5: "Tee", C5: 12 },
                    label: "two rows of the price list swapped",
                    tip: "Lock the price list ranges with $ so they don't slide when you fill down.",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If the first row is right, the ranges probably slid as you filled down. Lock them with $.",
                },
            },
        },
    ],
    cells: ["J2", "J3", "J4"],
    pass: {
        lead: "Three orders priced.",
        detail: "A SUMIFS gives the same answers here, but only because each item and size appears once. A lookup returns the matching row, even when there are repeats.",
    },
    hints: [
        "Start from your formula in `F3`, reading `H2` and `I2` instead.",
        "Lock the list with `$A$2:$A$7`, `$B$2:$B$7` and `$C$2:$C$7`, and leave `H2` and `I2` free to move.",
        "`=XLOOKUP(1, ($A$2:$A$7=H2)*($B$2:$B$7=I2), $C$2:$C$7)` in `J2`, then fill down.",
    ],
    solutions: [
        "=XLOOKUP(1,($A$2:$A$7=H2)*($B$2:$B$7=I2),$C$2:$C$7)",
        "=INDEX($C$2:$C$7,MATCH(1,($A$2:$A$7=H2)*($B$2:$B$7=I2),0))",
        "=XLOOKUP(H2&I2,$A$2:$A$7&$B$2:$B$7,$C$2:$C$7)",
    ],
    solution: [
        {
            do: "enter",
            cell: "J2",
            text: "=XLOOKUP(1,($A$2:$A$7=H2)*($B$2:$B$7=I2),$C$2:$C$7)",
        },
        { do: "select", range: "J2:J4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "lookups-on-two-conditions",
    title: "Lookups on two conditions",
    description: "Find the row where two columns both match.",
    level: "stretch",
    minutes: 8,
    icon: "layers-2",
    access: "pro",
    format: "challenge",
    sheet: LIST,
    steps: [why, one, orders],
});
