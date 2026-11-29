import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6];

/** An order priced from a list that isn't sorted, with three lookups that go wrong. */
const ORDER: SheetSpec = {
    rows: 9,
    cols: 8,
    cells: {
        A1: "SKU",
        B1: "Qty",
        C1: "Price",
        D1: "Subtotal",
        F3: "SKU",
        G3: "Item",
        H3: "Price",
        F4: 104,
        G4: "Folders",
        H4: 2.75,
        F5: 101,
        G5: "Notebook",
        H5: 4.5,
        F6: 103,
        G6: "Stapler",
        H6: 8,
        F7: 102,
        G7: "Pens",
        H7: 1.2,
        F8: 105,
        G8: "Tape",
        H8: 3.1,
        A2: 101,
        A3: 103,
        A4: 102,
        A5: 104,
        A6: "'105",
        B2: 12,
        B3: 3,
        B4: 40,
        B5: 20,
        B6: 15,
        C2: "=VLOOKUP(A2,$F$4:$H$8,3,FALSE)",
        C3: "=VLOOKUP(A3,$F$4:$H$8,3)",
        C4: "=VLOOKUP(A4,$F$4:$H$8,3,FALSE)",
        C5: "=VLOOKUP(A5,$F$4:$H$8,3,TRUE)",
        C6: "=VLOOKUP(A6,$F$4:$H$8,3,FALSE)",
        ...Object.fromEntries(rows.map((r) => [`D${R(r)}`, `=B${R(r)}*C${R(r)}`])),
    },
    formats: {
        ...Object.fromEntries(["C", "D"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
        ...Object.fromEntries([4, 5, 6, 7, 8].map((r) => [`H${R(r)}`, cur])),
    },
    widths: { G: 90 },
    headers: ["A1:D1", "F3:H3"],
    locked: ["A1:D1", "B2:B6", "F3:H8"],
    start: "C3",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "C3",
        symptom: "The stapler (SKU 103) is priced at $1.20, but the price list says $8.00.",
        checks: [
            {
                kind: "value",
                cells: "C3",
                expect: { formula: "=VLOOKUP(A3,$F$4:$H$8,3,FALSE)" },
                formula: true,
                changes: [{ set: { H6: 9 }, label: "the stapler's price changed to $9.00" }],
            },
        ],
        hint: "Compare the formula in `C3` with the one in `C2`. One argument is missing.",
        answer: "Add FALSE as the fourth argument: `=VLOOKUP(A3,$F$4:$H$8,3,FALSE)`.",
        why: "Without FALSE, VLOOKUP uses approximate match. It assumes the SKUs are sorted, searches by halving the list and lands on the wrong row.",
    },
    {
        cell: "C5",
        symptom: "Folders (SKU 104) show $1.20 as well. They should be $2.75.",
        checks: [
            {
                kind: "value",
                cells: "C5",
                expect: { formula: "=VLOOKUP(A5,$F$4:$H$8,3,FALSE)" },
                formula: true,
                changes: [{ set: { H4: 3 }, label: "the price of folders changed to $3.00" }],
            },
        ],
        hint: "This one has a fourth argument, but it's the wrong one.",
        answer: "Change TRUE to FALSE: `=VLOOKUP(A5,$F$4:$H$8,3,FALSE)`.",
        why: "TRUE asks for approximate match, the same as leaving the argument out. Only FALSE, or 0, asks for an exact match.",
    },
    {
        cell: "A6",
        symptom: "The tape (SKU 105) shows #N/A, but 105 is in the price list.",
        checks: [
            {
                kind: "value",
                cells: "A6",
                expect: 105,
                messages: {
                    wrong: {
                        lead: "`A6` still holds 105 as text.",
                        detail: "Select it and type 105 again so it's stored as a number.",
                    },
                },
            },
        ],
        hint: "The formula in `C6` matches the others. Look at `A6` itself: it sits on the left of its cell.",
        answer: "Select `A6` and type `105` to replace the text.",
        why: "`A6` held 105 stored as text. An exact match compares text with text and numbers with numbers, so it never found the number 105.",
    },
];

const fix: FixStep = {
    format: "fix",
    title: "Fix the order prices",
    task: "Three prices in this order are wrong. Find each cause and fix it. The price list is in `F3:H8`, and it isn't sorted.",
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Every price matches the list, and each lookup asks for an exact match.",
    solution: [
        { do: "enter", cell: "C3", text: "=VLOOKUP(A3,$F$4:$H$8,3,FALSE)" },
        { do: "enter", cell: "C5", text: "=VLOOKUP(A5,$F$4:$H$8,3,FALSE)" },
        { do: "enter", cell: "A6", text: "105" },
    ],
};

const safe: ChoiceStep = {
    format: "choice",
    title: "Which one is safe?",
    cols: 1,
    task: "The price list in `F3:H8` isn't sorted, and nobody plans to sort it.",
    question: "Which formula always finds the right price for the SKU in `A3`?",
    options: [
        {
            label: "=VLOOKUP(A3,$F$4:$H$8,3)",
            why: "With no fourth argument VLOOKUP uses approximate match, which needs a sorted list.",
        },
        {
            label: "=VLOOKUP(A3,$F$4:$H$8,3,TRUE)",
            why: "TRUE is approximate match too. It's the same as leaving the argument out.",
        },
        {
            label: "=VLOOKUP(A3,$F$4:$H$8,3,0)",
            why: "Right. 0 means the same as FALSE: an exact match, in any order.",
        },
    ],
    answer: 2,
    explain:
        "A wrong value with no error is the sign of approximate match on an unsorted list. FALSE or 0 fixes it, and XLOOKUP uses exact match unless you ask for something else.",
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "the-approximate-match-trap",
    title: "The approximate-match trap",
    description: "Why VLOOKUP returned the wrong price.",
    level: "starter",
    minutes: 6,
    icon: "circle-alert",
    access: "pro",
    format: "fix",
    sheet: ORDER,
    steps: [fix, safe],
});
