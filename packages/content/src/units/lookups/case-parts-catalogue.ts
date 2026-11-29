import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);
const orderRows = [2, 3, 4, 5, 6, 7];

/** A bike shop's order on one sheet and its parts catalogue on another. */
const BOOK: SheetSpec = {
    sheets: [
        {
            name: "Orders",
            cells: {
                A1: "Part no",
                B1: "Qty",
                C1: "Description",
                D1: "Line total",
                A2: "LT-410",
                B2: 2,
                A3: "CH-200",
                B3: 1,
                A4: "TU-530",
                B4: 6,
                A5: "BR-120",
                B5: 2,
                A6: "CB-310",
                B6: 4,
                A7: "TY-520",
                B7: 2,
            },
            formats: Object.fromEntries(orderRows.map((r) => [`D${R(r)}`, cur])),
        },
        {
            name: "Parts",
            cells: {
                A1: "Part no",
                B1: "Description",
                C1: "Unit price",
                D1: "Bin",
                A2: "BR-110",
                B2: "Brake pad set",
                C2: 24.5,
                D2: "A3",
                A3: "BR-115",
                B3: "Brake disc",
                C3: 41,
                D3: "A4",
                A4: "CH-200",
                B4: "Chain",
                C4: 18.75,
                D4: "B1",
                A5: "CB-310",
                B5: "Brake cable",
                C5: 6.2,
                D5: "B2",
                A6: "LT-405",
                B6: "Rear light",
                C6: 12.9,
                D6: "C1",
                A7: "LT-410",
                B7: "Front light",
                C7: 19.5,
                D7: "C2",
                A8: "TY-520",
                B8: "Tyre 700x28",
                C8: 27,
                D8: "D1",
                A9: "TU-530",
                B9: "Inner tube",
                C9: 5.4,
                D9: "D2",
            },
            formats: Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9].map((r) => [`C${R(r)}`, cur])),
        },
    ],
    rows: 10,
    cols: 4,
    widths: { A: 90, C: 120, D: 100 },
    locked: ["Orders!A1:D1", "Orders!A2:B7", "Parts!A1:D9"],
    headers: ["Orders!A1:D1", "Parts!A1:D1"],
    start: "C2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Look up the parts",
    where: "Orders!A1",
    minutes: 15,
    text: "A bike shop has sent an order to price against its parts catalogue. Describe each line, work out the line totals, check what happens when the catalogue is re-sorted and fix the shop's discount sheet. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Predict", "eye"],
        ["Fix the sheet", "wrench"],
    ],
    layout: "center",
};

const describe: GuidedStep = {
    format: "guided",
    title: "Describe each line",
    task: "In `C2:C7` on Orders, show each part's description from the Parts sheet. Show **Discontinued** for a part number that isn't in the catalogue.",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7"],
    checks: [
        {
            kind: "value",
            cells: "C2:C7",
            expect: {
                formula: '=XLOOKUP(A2,Parts!$A$2:$A$9,Parts!$B$2:$B$9,"Discontinued")',
            },
            formula: true,
            changes: [
                {
                    set: { A5: "BR-115" },
                    label: "the fourth line changed to BR-115, which is in the catalogue",
                },
                {
                    set: { "Parts!B4": "Chain, 11-speed" },
                    label: "the chain's description changed",
                },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "That part isn't in the catalogue. Show Discontinued instead of the error.",
                },
            },
        },
    ],
    pass: { lead: "BR-120 shows Discontinued." },
    solution: [
        {
            do: "enter",
            cell: "C2",
            text: '=XLOOKUP(A2,Parts!$A$2:$A$9,Parts!$B$2:$B$9,"Discontinued")',
        },
        { do: "select", range: "C2:C7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const total: GuidedStep = {
    format: "guided",
    title: "Line totals",
    task: "In `D2:D7`, work out each line's total: the quantity times the unit price on Parts. A discontinued part comes to 0.",
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6", "D7"],
    checks: [
        {
            kind: "value",
            cells: "D2:D7",
            expect: { formula: "=B2*XLOOKUP(A2,Parts!$A$2:$A$9,Parts!$C$2:$C$9,0)" },
            formula: true,
            changes: [
                { set: { "Parts!C9": 6 }, label: "the inner tube's price changed to $6.00" },
                { set: { A5: "BR-110" }, label: "the fourth line changed to BR-110" },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "A part that isn't in the catalogue should come to 0, not an error.",
                },
            },
        },
    ],
    pass: { lead: "Six line totals, with $0.00 for the discontinued part." },
    solution: [
        { do: "enter", cell: "D2", text: "=B2*XLOOKUP(A2,Parts!$A$2:$A$9,Parts!$C$2:$C$9,0)" },
        { do: "select", range: "D2:D7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const resort: PredictStep = {
    format: "predict",
    title: "The catalogue is re-sorted",
    task: "The shop sorts the Parts sheet by unit price, cheapest first.",
    sheet: "keep",
    start: "C2",
    question: "What happens to the descriptions and totals on Orders?",
    options: [
        "Nothing: each lookup finds its part by number, wherever the row is",
        "They mix up, because the rows moved",
        "They all show Discontinued until you refresh",
        "Only the line totals change",
    ],
    answer: 0,
    explain:
        "An exact-match lookup searches for the part number, so the order of the catalogue doesn't matter. A formula like `=Parts!B7` that points at a fixed row would have picked up the wrong part.",
    solution: [{ do: "press", key: "1" }],
};

const DISCOUNTS: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: {
        A1: "Order",
        B1: "Value",
        C1: "Discount",
        D1: "Net",
        E1: "From",
        F1: "Discount",
        A2: "Order 2201",
        B2: 86,
        A3: "Order 2202",
        B3: 240,
        A4: "Order 2203",
        B4: 615,
        A5: "Order 2204",
        B5: 250,
        A6: "Order 2205",
        B6: 130,
        C2: "=VLOOKUP(B2,$E$2:$F$5,2,TRUE)",
        C3: "=VLOOKUP(B3,$E$2:$F$5,2,FALSE)",
        C4: "=VLOOKUP(B4,$E$2:$F$4,2,TRUE)",
        C5: "=VLOOKUP(B5,$E$2:$F$5,2,TRUE)",
        C6: "=VLOOKUP(B6,$E$2:$F$5,1,TRUE)",
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`D${R(r)}`, `=B${R(r)}*(1-C${R(r)})`])),
        E2: 0,
        F2: 0,
        E3: 100,
        F3: 0.02,
        E4: 250,
        F4: 0.05,
        E5: 500,
        F5: 0.08,
    },
    formats: {
        ...Object.fromEntries(
            ["B", "D"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [c + R(r), cur])),
        ),
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`C${R(r)}`, pct])),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`E${R(r)}`, cur])),
        ...Object.fromEntries([2, 3, 4, 5].map((r) => [`F${R(r)}`, pct])),
    },
    widths: { A: 100 },
    headers: ["A1:D1", "E1:F1"],
    locked: ["A1:F1", "A2:B6", "D2:D6", "E2:F5"],
    start: "C3",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "C3",
        symptom: "Order 2202 shows #N/A for its discount.",
        checks: [
            {
                kind: "value",
                cells: "C3",
                expect: { formula: "=VLOOKUP(B3,$E$2:$F$5,2,TRUE)" },
                formula: true,
                changes: [{ set: { B3: 499 }, label: "the order's value changed to $499.00" }],
            },
        ],
        why: "FALSE asks for an exact match, and $240.00 isn't a band start. Bands need approximate match.",
    },
    {
        cell: "C4",
        symptom: "Order 2203 is over $500.00 but only gets 5%.",
        checks: [
            {
                kind: "value",
                cells: "C4",
                expect: { formula: "=VLOOKUP(B4,$E$2:$F$5,2,TRUE)" },
                formula: true,
                changes: [{ set: { F5: 0.1 }, label: "the top band changed to 10%" }],
            },
        ],
        why: "The table stopped at row 4, so the $500.00 band was left out and the lookup settled for the band below.",
    },
    {
        cell: "C6",
        symptom: "Order 2205's discount shows 10000%.",
        checks: [
            {
                kind: "value",
                cells: "C6",
                expect: { formula: "=VLOOKUP(B6,$E$2:$F$5,2,TRUE)" },
                formula: true,
                changes: [{ set: { B6: 60 }, label: "the order's value changed to $60.00" }],
            },
        ],
        why: "Column 1 returned the band's starting value, 100, shown as a percentage. The discount is column 2.",
    },
];

const fix: FixStep = {
    format: "fix",
    title: "Fix the discount sheet",
    task: "The shop's discount sheet has three problems. Find each one and fix it. The bands are in `E2:F5`.",
    sheet: DISCOUNTS,
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Every order gets the discount for its band.",
    solution: [
        { do: "enter", cell: "C3", text: "=VLOOKUP(B3,$E$2:$F$5,2,TRUE)" },
        { do: "enter", cell: "C4", text: "=VLOOKUP(B4,$E$2:$F$5,2,TRUE)" },
        { do: "enter", cell: "C6", text: "=VLOOKUP(B6,$E$2:$F$5,2,TRUE)" },
    ],
};

export default defineExercise({
    slug: "case-parts-catalogue",
    title: "Case: Parts catalogue",
    description: "A timed case on a parts list.",
    level: "stretch",
    minutes: 15,
    icon: "package",
    access: "pro",
    format: "case",
    sheet: BOOK,
    steps: [intro, describe, total, resort, fix],
});
