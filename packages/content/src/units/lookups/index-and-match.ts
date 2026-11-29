import type { AssembleStep } from "@cellwise/exercises/formats/assemble";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

/** A price list with the SKU in its last column, so VLOOKUP can't look left to the item. */
const LIST: SheetSpec = {
    rows: 7,
    cols: 7,
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "SKU",
        A2: "Notebook",
        B2: 4.5,
        C2: "P-101",
        A3: "Pens",
        B3: 1.2,
        C3: "P-102",
        A4: "Stapler",
        B4: 8,
        C4: "P-103",
        A5: "Folders",
        B5: 2.75,
        C5: "P-104",
        A6: "Tape",
        B6: 3.1,
        C6: "P-105",
        E1: "Order SKU",
        F1: "Item",
        G1: "Price",
        E2: "P-104",
    },
    formats: { B2: cur, B3: cur, B4: cur, B5: cur, B6: cur, G2: cur },
    widths: { A: 96, E: 100 },
    headers: ["A1:C1", "E1:G1"],
    locked: ["A1:C6", "E1:G1", "E2"],
    start: "F2",
};

const match: PredictStep = {
    format: "predict",
    title: "Where is it?",
    task: "MATCH finds a value in a range and returns its position. The 0 at the end asks for an exact match.",
    question: 'What does `=MATCH("P-103", C2:C6, 0)` return? Type the number.',
    answer: 3,
    explain:
        "P-103 is the third value in `C2:C6`, so MATCH returns 3. It counts from the top of the range, not from row 1 of the sheet, where P-103 is in row 4.",
    solution: [{ do: "type", text: "3" }],
};

const index: PredictStep = {
    format: "predict",
    title: "What's at that position?",
    task: "INDEX does the opposite: give it a range and a position, and it returns the value there.",
    question: "What does `=INDEX(A2:A6, 3)` return?",
    options: ["Stapler", "Pens", "P-103", "$8.00"],
    answer: 0,
    explain:
        "The third value in `A2:A6` is Stapler. Put the two together and MATCH finds the row while INDEX brings back the value from any column you like.",
    solution: [{ do: "press", key: "1" }],
};

// Each argument carries its comma, so every token in the bank is different.
const TOKENS = ["INDEX(", "A2:A6", ", MATCH(", "E2", ", C2:C6", ", 0)", ")"];

const build: AssembleStep = {
    format: "assemble",
    title: "Look to the left",
    task: "Build a formula for `F2` that finds the item for the SKU in `E2`. The SKUs are in column C, to the right of the items.",
    concept:
        "VLOOKUP can only return columns to the right of where it searches. INDEX and MATCH don't mind: MATCH searches `C2:C6`, and INDEX returns from `A2:A6`.",
    sheet: LIST,
    start: "F2",
    target: "F2",
    tokens: TOKENS,
    extra: ["VLOOKUP(", ", B2:B6", ", 1)"],
    expect: { formula: "=INDEX(A2:A6,MATCH(E2,C2:C6,0))" },
    changes: [
        {
            set: { E2: "P-102" },
            label: "E2 changed to P-102",
            tip: "Use `E2` in MATCH rather than a typed SKU.",
        },
    ],
    hints: [
        "INDEX goes on the outside. Its position comes from MATCH.",
        "MATCH takes the SKU, the SKU column and 0. INDEX takes the item column and that MATCH.",
    ],
    explain: "MATCH finds P-104 at position 4, and INDEX returns the fourth item.",
    solution: TOKENS.map((value) => ({
        do: "click" as const,
        testid: "fmt-assemble-token",
        attr: "data-value",
        value,
    })),
};

const price: GuidedStep = {
    format: "guided",
    title: "Bring back the price",
    task: "In `G2`, use INDEX and MATCH to find the price for the same SKU.",
    concept: "Keep the MATCH and change the range INDEX returns from. The price is in `B2:B6`.",
    sheet: "keep",
    start: "G2",
    cells: ["G2"],
    hints: [
        "It's the formula from `F2` with a different first range.",
        "INDEX now reads `B2:B6`. MATCH stays `MATCH(E2, C2:C6, 0)`.",
        "`=INDEX(B2:B6, MATCH(E2, C2:C6, 0))`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "G2",
            functions: ["INDEX", "MATCH"],
            messages: {
                empty: { lead: "`G2` is still empty.", detail: "Start with `=INDEX(`." },
                function: {
                    lead: "`G2` doesn't use both INDEX and MATCH.",
                    detail: "This step practises the pair: INDEX on the outside, MATCH for the position.",
                },
            },
        },
        {
            kind: "value",
            cells: "G2",
            expect: { formula: "=INDEX(B2:B6,MATCH(E2,C2:C6,0))" },
            formula: true,
            changes: [
                { set: { E2: "P-101" }, label: "the SKU in E2 changed to P-101" },
                { set: { B5: 3 }, label: "the price of folders changed to $3.00" },
            ],
            messages: {
                wrong: {
                    lead: "`G2` shows {value}.",
                    detail: "INDEX should return from the price column, `B2:B6`.",
                },
            },
        },
    ],
    pass: {
        lead: "Folders cost $2.75.",
        detail: "One MATCH can feed INDEX for as many columns as you need.",
    },
    solution: [{ do: "enter", cell: "G2", text: "=INDEX(B2:B6,MATCH(E2,C2:C6,0))" }],
};

export default defineExercise({
    slug: "index-and-match",
    title: "INDEX and MATCH",
    description: "Look up in any direction.",
    level: "core",
    minutes: 7,
    icon: "locate-fixed",
    access: "pro",
    format: "assemble",
    sheet: LIST,
    steps: [match, index, build, price],
});
