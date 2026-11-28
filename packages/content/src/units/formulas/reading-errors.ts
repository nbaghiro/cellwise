import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);

const REGIONS: SheetSpec = {
    rows: 8,
    cols: 8,
    cells: {
        A1: "Region",
        B1: "Sales",
        C1: "Share",
        D1: "Rep ID",
        E1: "Rep",
        F1: "Bonus",
        A2: "North",
        B2: 1200,
        A3: "South",
        B3: 950,
        A4: "East",
        B4: 1430,
        A5: "West",
        B5: 780,
        A6: "Total",
        B6: "=SUM(B2:B5)",
        C2: "=B2/$B$6",
        C3: "=B3/$B$6",
        C4: "=B4/B8",
        C5: "=B5/$B$6",
        D2: 11,
        D3: 12,
        D4: 13,
        D5: 14,
        E2: "=VLOOKUP(D2,$G$2:$H$5,2,FALSE)",
        E3: "=VLOOKUP(D3,$G$2:$H$5,2,FALSE)",
        E4: "=VLOOKUP(D4,$G$2:$H$5,2,FALSE)",
        E5: "=VLOOKUP(D5,$G$2:$H$4,2,FALSE)",
        F2: "=B2*$H$7",
        F3: "=B3*#REF!",
        F4: "=B4*$H$7",
        F5: "=B5*$H$7",
        G1: "ID",
        H1: "Name",
        G2: 11,
        H2: "Ana",
        G3: 12,
        H3: "Ben",
        G4: 13,
        H4: "Chen",
        G5: 14,
        H5: "Dina",
        G7: "Bonus rate",
        H7: 0.05,
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`B${R(r)}`, cur])),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`C${R(r)}`, pct])),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`F${R(r)}`, cur])),
        H7: pct,
        A6: { bold: true },
    },
    widths: { A: 80, G: 84 },
    headers: ["A1:F1", "G1:H1"],
    locked: ["A1:H1", "A2:B6", "D2:D5", "G2:H5", "G7:H7"],
    start: "C4",
};

const REGION_ISSUES: readonly FixIssue[] = [
    {
        cell: "C4",
        symptom: "East's share of sales shows #DIV/0!.",
        checks: [
            {
                kind: "value",
                cells: "C4",
                expect: { formula: "=B4/$B$6" },
                formula: true,
                changes: [{ set: { B4: 2000 }, label: "East's sales changed to $2,000.00" }],
            },
        ],
        hint: "`C4` divides by `B8`, which is empty. The total is in `B6`.",
        answer: "`=B4/$B$6`",
        why: "#DIV/0! means a formula divided by zero or by an empty cell. The total moved when the formula was copied without a $.",
    },
    {
        cell: "E5",
        symptom: "West's rep shows #N/A, but rep 14 is in the list.",
        checks: [
            {
                kind: "value",
                cells: "E5",
                expect: { formula: "=VLOOKUP(D5,$G$2:$H$5,2,FALSE)" },
                formula: true,
                changes: [{ set: { H5: "Dana" }, label: "rep 14's name changed to Dana" }],
            },
        ],
        hint: "Compare the range in `E5` with the one in `E4`. One row is missing.",
        answer: "`=VLOOKUP(D5,$G$2:$H$5,2,FALSE)`",
        why: "#N/A means a lookup didn't find what it was looking for. Here the range stopped at row 4, so rep 14 was never searched.",
    },
    {
        cell: "F3",
        symptom: "South's bonus shows #REF!.",
        checks: [
            {
                kind: "value",
                cells: "F3",
                expect: { formula: "=B3*$H$7" },
                formula: true,
                changes: [{ set: { H7: 0.1 }, label: "the bonus rate changed to 10%" }],
            },
        ],
        hint: "The cell this formula used was deleted. The bonus rate is in `H7` now.",
        answer: "`=B3*$H$7`",
        why: "#REF! means a reference points at a cell that no longer exists, usually after a row, column or sheet was deleted. Excel can't guess the new place, so you rewrite it.",
    },
];

const GROWTH: SheetSpec = {
    rows: 7,
    cols: 7,
    cells: {
        A1: "Store",
        B1: "2024",
        C1: "2026",
        D1: "Growth a year",
        E1: "Region",
        A2: "Main Street",
        B2: 1200,
        C2: 1452,
        A3: "Station",
        B3: 900,
        C3: 1089,
        A4: "Harbour",
        B4: "1,050 (est)",
        C4: 1134,
        A5: "Market",
        B5: -800,
        C5: 968,
        A6: "Total",
        B6: "=SUM(B2:B5)",
        C6: "=SUMM(C2:C5)",
        D2: "=(C2/B2)^(1/2)-1",
        D3: "=(C3/B3)^(1/2)-1",
        D4: "=(C4/B4)^(1/2)-1",
        D5: "=(C5/B5)^(1/2)-1",
        E2: "North",
        E3: "South",
        E4: "North",
        E5: "East",
        G1: "Regions",
        G2: "=UNIQUE(E2:E5)",
        G3: "see note",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [c + R(r), cur])),
        ),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`D${R(r)}`, pct])),
        A6: { bold: true },
    },
    widths: { A: 110, B: 100, D: 110 },
    headers: ["A1:E1", "G1"],
    locked: ["A1:G1", "A2:A6", "C2:C5", "D2:E5"],
    start: "C6",
};

const GROWTH_ISSUES: readonly FixIssue[] = [
    {
        cell: "C6",
        symptom: "The 2026 total shows #NAME?.",
        checks: [
            {
                kind: "value",
                cells: "C6",
                expect: { formula: "=SUM(C2:C5)" },
                formula: true,
                changes: [
                    { set: { C2: 2000 }, label: "Main Street's 2026 sales changed to $2,000.00" },
                ],
            },
        ],
        hint: "Read the function name in `C6` letter by letter.",
        answer: "`=SUM(C2:C5)`",
        why: "#NAME? means Excel doesn't recognise a word in the formula: a misspelt function, a name that was never defined, or text without quotes.",
    },
    {
        cell: "B4",
        symptom: "Harbour's growth shows #VALUE!.",
        checks: [{ kind: "value", cells: "B4", expect: 1050 }],
        hint: "`B4` holds words as well as a number. A calculation can't multiply text.",
        answer: "Type `1050` in `B4`.",
        why: "#VALUE! means a value has the wrong type for the calculation, such as text where a number belongs.",
    },
    {
        cell: "B5",
        symptom: "Market's growth shows #NUM!.",
        checks: [{ kind: "value", cells: "B5", expect: 800 }],
        hint: "Market's 2024 sales are negative. The growth formula takes a square root of the ratio.",
        answer: "Type `800` in `B5`.",
        why: "#NUM! means the maths has no answer, here the square root of a negative number. The minus sign in `B5` was a typo.",
    },
    {
        cell: "G2",
        symptom: "The list of regions in `G2` shows #SPILL!.",
        checks: [
            {
                kind: "value",
                cells: "G2:G4",
                expect: ["North", "South", "East"],
                formula: true,
            },
        ],
        hint: "UNIQUE needs three empty cells below `G2`, and `G3` has a note in it.",
        answer: "Select `G3` and press Delete.",
        why: "#SPILL! means a formula that returns several values has no room for them. Clear the cells in its way and the list fills in.",
    },
];

const usual: FixStep = {
    format: "fix",
    title: "Three common errors",
    task: "Three cells in this sales sheet show an error. Read what each one says, find the cause and fix it. The rep list is in `G1:H5`.",
    sheet: REGIONS,
    issues: REGION_ISSUES,
    checks: REGION_ISSUES.flatMap((issue) => issue.checks),
    done: "Every share, rep and bonus is back, and each one follows its inputs.",
    solution: [
        { do: "enter", cell: "C4", text: "=B4/$B$6" },
        { do: "enter", cell: "E5", text: "=VLOOKUP(D5,$G$2:$H$5,2,FALSE)" },
        { do: "enter", cell: "F3", text: "=B3*$H$7" },
    ],
};

const more: FixStep = {
    format: "fix",
    title: "Four more",
    task: "This sheet works out each store's growth a year over two years. Four cells show an error; fix each cause.",
    sheet: GROWTH,
    issues: GROWTH_ISSUES,
    checks: GROWTH_ISSUES.flatMap((issue) => issue.checks),
    done: "The total adds up, every store has a growth rate and the region list has room.",
    solution: [
        { do: "enter", cell: "C6", text: "=SUM(C2:C5)" },
        { do: "enter", cell: "B4", text: "1050" },
        { do: "enter", cell: "B5", text: "800" },
        { do: "select", range: "G3" },
        { do: "press", key: "Delete" },
    ],
};

export default defineExercise({
    slug: "reading-errors",
    title: "Reading errors",
    description: "What #DIV/0!, #N/A, #REF!, #NAME?, #VALUE!, #NUM! and #SPILL! are telling you.",
    level: "core",
    minutes: 8,
    icon: "triangle-alert",
    access: "pro",
    format: "fix",
    steps: [usual, more],
});
