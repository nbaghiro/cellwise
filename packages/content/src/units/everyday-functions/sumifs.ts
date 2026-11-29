import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

/** Wholesale orders by region and product, with a summary table to fill. */
const ORDERS: SheetSpec = {
    rows: 11,
    cols: 7,
    cells: {
        A1: "Region",
        B1: "Product",
        C1: "Amount",
        A2: "North",
        B2: "Coffee",
        C2: 420,
        A3: "South",
        B3: "Tea",
        C3: 180,
        A4: "North",
        B4: "Tea",
        C4: 150,
        A5: "East",
        B5: "Coffee",
        C5: 390,
        A6: "South",
        B6: "Coffee",
        C6: 510,
        A7: "North",
        B7: "Coffee",
        C7: 275,
        A8: "East",
        B8: "Tea",
        C8: 220,
        A9: "South",
        B9: "Tea",
        C9: 95,
        A10: "North",
        B10: "Tea",
        C10: 130,
        A11: "East",
        B11: "Coffee",
        C11: 160,
        E2: "Region",
        F2: "Coffee",
        G2: "Tea",
        E3: "North",
        E4: "South",
        E5: "East",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((r) => [`C${R(r)}`, cur])),
        ...Object.fromEntries(["F", "G"].flatMap((c) => [3, 4, 5].map((r) => [c + R(r), cur]))),
    },
    widths: { F: 96, G: 96 },
    locked: ["A1:C11", "E2:G2", "E3:E5"],
    headers: ["A1:C1", "E2:G2"],
    start: "F3",
};

const one: ChallengeStep = {
    format: "challenge",
    title: "Coffee in the North",
    task: "In `F3`, total the Coffee orders from the North region.",
    concept:
        '**SUMIFS** takes the range to add first, then pairs of a range to test and the condition: `=SUMIFS(C2:C11,A2:A11,"North",B2:B11,"Coffee")`. A row is added only when every condition holds.',
    start: "F3",
    cells: ["F3"],
    hints: [
        "Start with the amounts, then add one pair for the region and one for the product.",
        'The region pair is `A2:A11,"North"`. The product pair works the same way on column B.',
        '`=SUMIFS(C2:C11,A2:A11,"North",B2:B11,"Coffee")`',
    ],
    checks: [
        {
            kind: "value",
            cells: "F3",
            expect: { formula: '=SUMIFS(C2:C11,A2:A11,"North",B2:B11,"Coffee")' },
            formula: true,
            changes: [
                {
                    set: { A3: "North", B3: "Coffee" },
                    label: "row 3 changed to North and Coffee",
                    tip: "Adding the matching cells one by one only works for today's rows. SUMIFS follows the labels.",
                },
                { set: { C7: 300 }, label: "the second North Coffee order changed to $300.00" },
            ],
            messages: {
                wrong: {
                    lead: "`F3` shows {value}.",
                    detail: "It should be {expected}. Check that the amounts come first and each condition sits next to its range.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=SUMIFS(C2:C11,A2:A11,"North",B2:B11,"Coffee")',
        "=SUMIFS(C2:C11,A2:A11,E3,B2:B11,F2)",
        '=SUMPRODUCT((A2:A11="North")*(B2:B11="Coffee")*C2:C11)',
    ],
    solution: [{ do: "enter", cell: "F3", text: '=SUMIFS(C2:C11,A2:A11,"North",B2:B11,"Coffee")' }],
};

const table: ChallengeStep = {
    format: "challenge",
    title: "Fill the table",
    task: "Fill `F3:G5` with the total for each region and product. Write one formula that reads the labels in column E and row 2, and fill it across the table.",
    concept:
        "To fill one formula both ways, lock the data ranges with `$`, lock the column of the region label (`$E3`) and the row of the product label (`F$2`).",
    sheet: "keep",
    start: "F3",
    cells: ["F3", "G3", "F4", "G4", "F5", "G5"],
    hints: [
        "Replace the quoted conditions with the labels: `$E3` for the region and `F$2` for the product.",
        "Lock the three data ranges too: `$C$2:$C$11`, `$A$2:$A$11` and `$B$2:$B$11`.",
        "`=SUMIFS($C$2:$C$11,$A$2:$A$11,$E3,$B$2:$B$11,F$2)` in `F3`, filled down and right.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F3:G5",
            expect: { formula: "=SUMIFS($C$2:$C$11,$A$2:$A$11,$E3,$B$2:$B$11,F$2)" },
            formula: true,
            changes: [
                {
                    set: { E5: "West", A11: "West" },
                    label: "the last region label and row 11 changed to West",
                    tip: "Point at the labels instead of typing the names, so the table follows them.",
                },
                { set: { C9: 200 }, label: "the second South Tea order changed to $200.00" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If `F3` is right, a reference probably moved when you filled. Check the `$` signs.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        "=SUMIFS($C$2:$C$11,$A$2:$A$11,$E3,$B$2:$B$11,F$2)",
        "=SUMPRODUCT(($A$2:$A$11=$E3)*($B$2:$B$11=F$2)*$C$2:$C$11)",
    ],
    solution: [
        { do: "enter", cell: "F3", text: "=SUMIFS($C$2:$C$11,$A$2:$A$11,$E3,$B$2:$B$11,F$2)" },
        { do: "select", range: "F3:G3" },
        { do: "keys", shortcut: "fillRight" },
        { do: "select", range: "F3:G5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "sumifs",
    title: "SUMIFS",
    description: "Add the rows that meet several conditions.",
    level: "core",
    minutes: 7,
    icon: "square-sigma",
    access: "pro",
    format: "challenge",
    sheet: ORDERS,
    steps: [one, table],
});
