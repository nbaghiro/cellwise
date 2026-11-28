// Formula challenge: an open problem where any correct method passes. Nothing is judged until
// Check, so a half-built answer never shows as wrong. The checks re-run the formula with changed
// inputs, so a typed answer or hand-picked cells fail with their own message. After a pass the
// learner sees the other solutions the author wrote; nothing records other players' answers.
import { defineFormat } from "../core/format";
import type { SheetSpec } from "../core/sheet";
import type { StepBase } from "../core/types";

export interface ChallengeStep extends StepBase {
    /** Other correct formulas, the model answer first, shown after a pass. */
    readonly solutions?: readonly string[];
}

const compact = (formula: string) => formula.replace(/\s/g, "").toUpperCase();

/** The author's solutions that differ from the learner's formula. */
export function otherSolutions(step: ChallengeStep, mine: string): string[] {
    return (step.solutions ?? []).filter((s) => compact(s) !== compact(mine));
}

const R = (row: number) => String(row);
const currency = { number: "currency" } as const;

const SALES = {
    A1: "Region",
    B1: "Rep",
    C1: "Revenue",
    A2: "North",
    B2: "Ana",
    C2: 1200,
    A3: "South",
    B3: "Ben",
    C3: 950,
    A4: "North",
    B4: "Chen",
    C4: 780,
    A5: "East",
    B5: "Dee",
    C5: 1430,
    A6: "North",
    B6: "Eli",
    C6: 610,
    A7: "West",
    B7: "Fay",
    C7: 1105,
    A8: "South",
    B8: "Gus",
    C8: 870,
} as const;

const NORTH_SHEET: SheetSpec = {
    rows: 9,
    cols: 5,
    widths: { E: 110 },
    cells: { ...SALES, E1: "North total" },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => [`C${R(r)}`, currency])),
        E2: currency,
    },
    headers: ["A1", "B1", "C1", "E1"],
    locked: ["A1:C8", "E1"],
    start: "E2",
};

const PRICES = {
    A1: "SKU",
    B1: "Item",
    C1: "Price",
    A2: "P-101",
    B2: "Notebook",
    C2: 4.5,
    A3: "P-102",
    B3: "Pens",
    C3: 1.2,
    A4: "P-103",
    B4: "Stapler",
    C4: 8,
    A5: "P-104",
    B5: "Folders",
    C5: 2.75,
    A6: "P-105",
    B6: "Tape",
    C6: 3.1,
} as const;

const ORDER_SHEET: SheetSpec = {
    rows: 7,
    cols: 6,
    widths: { B: 96, E: 100 },
    cells: {
        ...PRICES,
        E1: "Order SKU",
        F1: "Price",
        E2: "P-104",
        E3: "P-101",
        E4: "P-105",
        E5: "P-103",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`C${R(r)}`, currency])),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`F${R(r)}`, currency])),
    },
    headers: ["A1", "B1", "C1", "E1", "F1"],
    locked: ["A1:C6", "E1:F1", "E2:E5"],
    start: "F2",
};

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const SAMPLE_STEPS: readonly ChallengeStep[] = [
    {
        format: "challenge",
        title: "North region revenue",
        task: "In `E2`, write a formula for the total revenue of the North region.",
        sheet: NORTH_SHEET,
        checks: [
            {
                kind: "formula",
                cells: "E2",
                banned: [
                    {
                        pattern: "^=\\s*2590\\s*$",
                        message: {
                            lead: "`E2` has the answer typed in.",
                            detail: "Write a formula so it changes when the data does.",
                        },
                    },
                ],
            },
            {
                kind: "value",
                cells: "E2",
                expect: { formula: '=SUMIF(A2:A8,"North",C2:C8)' },
                formula: true,
                changes: [
                    {
                        set: { A3: "North" },
                        label: "A3 changed from South to North",
                        tip: "Adding the North cells one by one only works for today's data. A conditional sum follows the labels.",
                    },
                    { set: { C2: 1500 }, label: "Ana's revenue changed to $1,500" },
                ],
            },
        ],
        cells: ["E2"],
        pass: SOLVED,
        hints: [
            "You want to add revenue only where the region is North.",
            'SUMIF takes a range to test, the condition and the range to add: `=SUMIF(A2:A8, "North", ...)`.',
            '`=SUMIF(A2:A8,"North",C2:C8)`',
        ],
        solutions: [
            '=SUMIF(A2:A8,"North",C2:C8)',
            '=SUMIFS(C2:C8,A2:A8,"North")',
            '=SUM(IF(A2:A8="North",C2:C8))',
        ],
        solution: [{ do: "enter", cell: "E2", text: '=SUMIF(A2:A8,"North",C2:C8)' }],
    },
    {
        format: "challenge",
        title: "Price the whole order",
        task: "Fill `F2:F5` with the price of each SKU in column E. Use any lookup you like.",
        sheet: ORDER_SHEET,
        checks: [
            {
                kind: "value",
                cells: "F2:F5",
                expect: { formula: "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)" },
                formula: true,
                changes: [
                    { set: { C2: 5 }, label: "the price of P-101 changed to $5.00" },
                    {
                        set: {
                            A3: "P-104",
                            B3: "Folders",
                            C3: 2.75,
                            A5: "P-102",
                            B5: "Pens",
                            C5: 1.2,
                        },
                        label: "P-102 and P-104 swapped rows in the price list",
                        tip: "Lock the table ranges with $ so they don't slide when you fill down.",
                    },
                ],
                messages: {
                    wrong: {
                        lead: "{cell} shows {value}.",
                        detail: "It should be {expected}. If the rows above are right, the ranges probably slid when you filled down. Lock them with $.",
                    },
                },
            },
        ],
        cells: ["F2", "F3", "F4", "F5"],
        pass: SOLVED,
        hints: [
            "Write the formula once in F2 so it works when filled down.",
            "The ranges need dollar signs: `$A$2:$A$6` and `$C$2:$C$6`. Then fill down with [[fillDown]].",
            "`=XLOOKUP(E2, $A$2:$A$6, $C$2:$C$6)`, filled down to F5.",
        ],
        solutions: [
            "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)",
            "=VLOOKUP(E2,$A$2:$C$6,3,FALSE)",
            "=INDEX($C$2:$C$6,MATCH(E2,$A$2:$A$6,0))",
        ],
        solution: [
            { do: "enter", cell: "F2", text: "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)" },
            { do: "select", range: "F2:F5" },
            { do: "keys", shortcut: "fillDown" },
        ],
    },
];

const challenge = defineFormat<ChallengeStep>({
    id: "challenge",
    label: "Formula challenge",
    icon: "flask-conical",
    kicker: "Challenge",
    family: "apply",
    description:
        "An open problem with any correct method accepted. After solving, compare your formula with other ways to write it.",
    live: false,
    idle: () => "Any correct method passes. Press Check when you're ready.",
    validate: (step) => {
        const problems: string[] = [];
        if (!step.checks?.some((c) => c.kind === "value" && c.formula))
            problems.push("A challenge needs a value check that asks for a formula.");
        if (!step.checks?.some((c) => c.kind === "value" && c.changes?.length))
            problems.push("A challenge should re-run its answer with changed inputs.");
        return problems;
    },
    sample: { format: "challenge", steps: SAMPLE_STEPS },
});

export default challenge;
