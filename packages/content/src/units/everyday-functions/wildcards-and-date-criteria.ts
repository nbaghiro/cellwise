import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const date = { number: "date" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/** A quarter of invoices, with a summary that uses criteria wrongly. */
const INVOICES: SheetSpec = {
    rows: 11,
    cols: 7,
    cells: {
        A1: "Date",
        B1: "Customer",
        C1: "Region",
        D1: "Amount",
        A2: "2026-01-05",
        B2: "Harbor Cafe",
        C2: "North East",
        D2: 320,
        A3: "2026-01-12",
        B3: "Bloom Florist",
        C3: "South",
        D3: 210,
        A4: "2026-01-20",
        B4: "Harbor Hotel",
        C4: "North West",
        D4: 540,
        A5: "2026-02-02",
        B5: "Pine Books",
        C5: "South West",
        D5: 180,
        A6: "2026-02-09",
        B6: "Harbor Cafe",
        C6: "North East",
        D6: 260,
        A7: "2026-02-17",
        B7: "Kiln Studio",
        C7: "Central",
        D7: 400,
        A8: "2026-02-25",
        B8: "Bloom Florist",
        C8: "South",
        D8: 150,
        A9: "2026-03-03",
        B9: "Pine Books",
        C9: "North West",
        D9: 230,
        A10: "2026-03-11",
        B10: "Harbor Hotel",
        C10: "North West",
        D10: 610,
        A11: "2026-03-19",
        B11: "Kiln Studio",
        C11: "Central",
        D11: 350,
        F1: "From",
        G1: "2026-02-01",
        F2: "To",
        G2: "2026-02-28",
        F4: "North regions",
        G4: '=SUMIFS(D2:D11,C2:C11,"North")',
        F5: "Harbor invoices",
        G5: '=COUNTIFS(B2:B11,"Harbor")',
        F6: "From to To",
        G6: '=SUMIFS(D2:D11,A2:A11,">=G1",A2:A11,"<=G2")',
        F7: "Invoices since From",
        G7: '=COUNTIFS(A2:A11,">=2026-02-01")',
    },
    formats: {
        ...Object.fromEntries(rows.map((r) => [`A${R(r)}`, date])),
        ...Object.fromEntries(rows.map((r) => [`D${R(r)}`, cur])),
        G1: date,
        G2: date,
        G4: cur,
        G6: cur,
    },
    widths: { A: 100, B: 120, C: 100, F: 140, G: 100 },
    locked: ["A1:D11", "F1:F7"],
    headers: ["A1:D1"],
    start: "G4",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "G4",
        symptom: "North regions shows $0.00, but there are North East and North West invoices.",
        checks: [
            {
                kind: "value",
                cells: "G4",
                expect: { formula: '=SUMIFS(D2:D11,C2:C11,"North*")' },
                formula: true,
                changes: [{ set: { C5: "North West" }, label: "Pine Books moved to North West" }],
            },
        ],
        hint: 'A condition such as `"North"` only matches cells that say exactly North.',
        answer: '`=SUMIFS(D2:D11,C2:C11,"North*")`',
        why: 'An asterisk stands for any characters, so `"North*"` matches North East and North West. `"*north*"` would also match North anywhere in the text, in any case.',
    },
    {
        cell: "G5",
        symptom: "Harbor invoices says 0. Harbor Cafe and Harbor Hotel have four between them.",
        checks: [
            {
                kind: "value",
                cells: "G5",
                expect: { formula: '=COUNTIFS(B2:B11,"Harbor*")' },
                formula: true,
                changes: [
                    { set: { B3: "Harbor Bakery" }, label: "a Harbor Bakery invoice came in" },
                ],
            },
        ],
        hint: "The customer names start with Harbor and go on after it.",
        answer: '`=COUNTIFS(B2:B11,"Harbor*")`',
        why: '`"Harbor*"` matches any name that starts with Harbor. A question mark matches exactly one character, if you ever need that instead.',
    },
    {
        cell: "G6",
        symptom: "The total between the two dates is $0.00, though February had four invoices.",
        checks: [
            {
                kind: "value",
                cells: "G6",
                expect: { formula: '=SUMIFS(D2:D11,A2:A11,">="&G1,A2:A11,"<="&G2)' },
                formula: true,
                changes: [{ set: { G1: "2026-01-15" }, label: "From changed to 15 Jan 2026" }],
            },
        ],
        hint: "Inside the quotes, `G1` is just the letters G and 1. It isn't read as a cell.",
        answer: '`=SUMIFS(D2:D11,A2:A11,">="&G1,A2:A11,"<="&G2)`',
        why: 'Keep the operator in quotes and join the cell on with `&`: `">="&G1`. Excel then compares each date with the date in `G1`.',
    },
    {
        cell: "G7",
        symptom: "I changed the From date and the count of invoices since then didn't move.",
        checks: [
            {
                kind: "value",
                cells: "G7",
                expect: { formula: '=COUNTIFS(A2:A11,">="&G1)' },
                formula: true,
                changes: [{ set: { G1: "2026-03-01" }, label: "From changed to 1 Mar 2026" }],
            },
        ],
        hint: "The date is typed into the condition, so it never sees `G1`.",
        answer: '`=COUNTIFS(A2:A11,">="&G1)`',
        why: "A date typed into a condition works until the date changes. Reading it from `G1` keeps the count in step.",
    },
];

const fix: FixStep = {
    format: "fix",
    title: "Fix the invoice summary",
    task: "Four totals in this summary are wrong. Find each cause and fix it. The date range is in `G1` and `G2`.",
    concept:
        'In a condition, `*` matches any run of characters and `?` matches one. To compare with a cell, join it on: `">="&G1`.',
    sheet: INVOICES,
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Each total matches part of a name or reads its dates from `G1` and `G2`.",
    solution: [
        { do: "enter", cell: "G4", text: '=SUMIFS(D2:D11,C2:C11,"North*")' },
        { do: "enter", cell: "G5", text: '=COUNTIFS(B2:B11,"Harbor*")' },
        { do: "enter", cell: "G6", text: '=SUMIFS(D2:D11,A2:A11,">="&G1,A2:A11,"<="&G2)' },
        { do: "enter", cell: "G7", text: '=COUNTIFS(A2:A11,">="&G1)' },
    ],
};

export default defineExercise({
    slug: "wildcards-and-date-criteria",
    title: "Wildcards and date criteria",
    description: "Match part of a name, or dates between two cells.",
    level: "stretch",
    minutes: 7,
    icon: "search",
    access: "pro",
    format: "fix",
    steps: [fix],
});
