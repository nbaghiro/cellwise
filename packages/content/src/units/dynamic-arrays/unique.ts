import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const ORDERS: SheetSpec = {
    rows: 13,
    cols: 10,
    cells: {
        A1: "Customer",
        B1: "Product",
        C1: "Amount",
        A2: "Harbour Café",
        B2: "Espresso beans",
        C2: 84,
        A3: "Lantern Books",
        B3: "Oat milk",
        C3: 36,
        A4: "Harbour Café",
        B4: "Oat milk",
        C4: 36,
        A5: "Pine & Co",
        B5: "Filter papers",
        C5: 12,
        A6: "Lantern Books",
        B6: "Espresso beans",
        C6: 84,
        A7: "Northside Gym",
        B7: "Cold brew",
        C7: 60,
        A8: "Harbour Café",
        B8: "Cold brew",
        C8: 60,
        A9: "Pine & Co",
        B9: "Espresso beans",
        C9: 84,
        A10: "Mill Street Deli",
        B10: "Oat milk",
        C10: 36,
        A11: "Harbour Café",
        B11: "Filter papers",
        C11: 12,
        A12: "Lantern Books",
        B12: "Cold brew",
        C12: 60,
        E1: "Customers",
        F1: "How many",
        H1: "Products",
        J1: "Ordered once",
    },
    formats: formatCells(["C"], rowsFrom(2, 12), cur),
    widths: { A: 130, B: 120, E: 130, F: 90, H: 120, J: 130 },
    headers: ["A1:C1", "E1:F1", "H1", "J1"],
    locked: ["A1:C12", "E1:F1", "H1", "J1"],
    start: "E2",
};

const customers: GuidedStep = {
    format: "guided",
    title: "Each customer once",
    task: "In `E2`, list each customer once.",
    concept:
        "`=UNIQUE(A2:A12)` keeps the first time each value appears and drops the repeats. Add an order from a new customer and the list grows.",
    start: "E2",
    cells: ["E2"],
    hints: ["UNIQUE needs only the range.", "Use `A2:A12`.", "`=UNIQUE(A2:A12)` in `E2`."],
    checks: [
        { kind: "formula", cells: "E2", functions: ["UNIQUE"] },
        {
            kind: "value",
            cells: "E2:E6",
            expect: spilled("=UNIQUE($A$2:$A$12)", 5),
            formula: true,
            changes: [{ set: { A3: "Pine & Co" }, label: "the second order moved to Pine & Co" }],
            messages: spillMessages("E2"),
        },
    ],
    pass: { lead: "Five customers from eleven orders." },
    solution: [{ do: "enter", cell: "E2", text: "=UNIQUE(A2:A12)" }],
};

const howMany: GuidedStep = {
    format: "guided",
    title: "Count them",
    task: "In `F2`, count how many different customers there are.",
    concept:
        "Wrap UNIQUE in COUNTA to count the distinct values: `=COUNTA(UNIQUE(A2:A12))`. `=ROWS(E2#)` gives the same answer from the list you already have.",
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        "Count the items in the unique list.",
        "COUNTA counts every value, text included.",
        "`=COUNTA(UNIQUE(A2:A12))` in `F2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2",
            expect: { formula: "=COUNTA(UNIQUE(A2:A12))" },
            formula: true,
            changes: [
                {
                    set: { A12: "Corner Florist" },
                    label: "the last order came from a new customer",
                },
            ],
            messages: {
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: "It should be {expected}. Count the distinct customers, not the orders.",
                },
            },
        },
    ],
    pass: { lead: "5 customers." },
    solution: [{ do: "enter", cell: "F2", text: "=COUNTA(UNIQUE(A2:A12))" }],
};

const products: GuidedStep = {
    format: "guided",
    title: "A sorted list of products",
    task: "In `H2`, list each product once, from A to Z.",
    concept:
        "Functions that return arrays nest: `=SORT(UNIQUE(B2:B12))` removes the repeats, then sorts what's left.",
    sheet: "keep",
    start: "H2",
    cells: ["H2"],
    hints: [
        "Remove the repeats first, then sort.",
        "Put UNIQUE inside SORT.",
        "`=SORT(UNIQUE(B2:B12))` in `H2`.",
    ],
    checks: [
        { kind: "formula", cells: "H2", functions: ["SORT", "UNIQUE"] },
        {
            kind: "value",
            cells: "H2:H5",
            expect: spilled("=SORT(UNIQUE($B$2:$B$12))", 4),
            formula: true,
            changes: [
                {
                    set: { B5: "Almond milk", B11: "Almond milk" },
                    label: "filter papers were renamed Almond milk",
                },
            ],
            messages: spillMessages("H2"),
        },
    ],
    pass: { lead: "Four products, from Cold brew to Oat milk." },
    solution: [{ do: "enter", cell: "H2", text: "=SORT(UNIQUE(B2:B12))" }],
};

const once: GuidedStep = {
    format: "guided",
    title: "Customers who ordered once",
    task: "In `J2`, list the customers who appear exactly once.",
    concept:
        "UNIQUE's third argument, TRUE, keeps only values that appear once: `=UNIQUE(A2:A12,,TRUE)`. The empty second argument keeps the default of comparing rows.",
    sheet: "keep",
    start: "J2",
    cells: ["J2"],
    hints: [
        "UNIQUE has a third argument for values that appear exactly once.",
        "Leave the second argument empty with two commas.",
        "`=UNIQUE(A2:A12,,TRUE)` in `J2`.",
    ],
    checks: [
        { kind: "formula", cells: "J2", functions: ["UNIQUE"] },
        {
            kind: "value",
            cells: "J2:J3",
            expect: spilled("=UNIQUE($A$2:$A$12,,TRUE)", 2),
            formula: true,
            changes: [
                {
                    set: { A7: "Mill Street Deli", A10: "Northside Gym" },
                    label: "the gym and the deli swapped orders",
                },
            ],
            messages: spillMessages("J2"),
        },
    ],
    pass: { lead: "Northside Gym and Mill Street Deli ordered once." },
    solution: [{ do: "enter", cell: "J2", text: "=UNIQUE(A2:A12,,TRUE)" }],
};

export default defineExercise({
    slug: "unique",
    title: "UNIQUE",
    description: "A list of distinct values that stays current.",
    level: "starter",
    minutes: 6,
    icon: "fingerprint",
    access: "pro",
    format: "guided",
    sheet: ORDERS,
    steps: [customers, howMany, products, once],
});
