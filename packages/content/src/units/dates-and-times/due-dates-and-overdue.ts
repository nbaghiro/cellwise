import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6, 7];

const INVOICES: SheetSpec = {
    rows: 8,
    cols: 10,
    cells: {
        A1: "Invoice",
        B1: "Issued",
        C1: "Terms",
        D1: "Amount",
        E1: "Paid on",
        F1: "Due",
        G1: "Status",
        H1: "Days late",
        J1: "As of",
        J2: "2026-11-20",
        A2: "INV-301",
        B2: "2026-09-15",
        C2: 30,
        D2: 1200,
        E2: "2026-10-10",
        A3: "INV-302",
        B3: "2026-10-01",
        C3: 30,
        D3: 860,
        A4: "INV-303",
        B4: "2026-10-12",
        C4: 14,
        D4: 2400,
        E4: "2026-10-30",
        A5: "INV-304",
        B5: "2026-10-28",
        C5: 30,
        D5: 450,
        A6: "INV-305",
        B6: "2026-11-02",
        C6: 14,
        D6: 1730,
        A7: "INV-306",
        B7: "2026-11-09",
        C7: 30,
        D7: 990,
    },
    formats: {
        ...Object.fromEntries(["B", "E", "F"].flatMap((c) => rows.map((r) => [c + R(r), date]))),
        ...Object.fromEntries(rows.map((r) => [`D${R(r)}`, cur])),
        J2: date,
    },
    widths: { B: 110, E: 110, F: 110, G: 90, J: 110 },
    locked: ["A1:H1", "A2:E7", "J1:J2"],
    headers: ["A1:H1", "J1"],
    start: "F2",
};

const due: ChallengeStep = {
    format: "challenge",
    title: "Due dates",
    task: "Each invoice is due a number of days after it's issued, given in Terms. In `F2:F7`, work out the due dates.",
    concept: "A date is a count of days, so adding 30 to a date gives the date 30 days later.",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5", "F6", "F7"],
    hints: [
        "Add the terms to the issue date.",
        "The issue date is in column B and the terms are in column C.",
        "`=B2+C2` in `F2`, filled down to `F7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:F7",
            expect: { formula: "=B2+C2" },
            formula: true,
            changes: [{ set: { C3: 60 }, label: "INV-302's terms changed to 60 days" }],
        },
    ],
    pass: {
        lead: "INV-302 was due on 31 October.",
        detail: "Change the terms and the due date follows.",
    },
    solutions: ["=B2+C2", "=SUM(B2:C2)"],
    solution: [
        { do: "enter", cell: "F2", text: "=B2+C2" },
        { do: "select", range: "F2:F7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const status: ChallengeStep = {
    format: "challenge",
    title: "Paid, overdue or open",
    task: "In `G2:G7`, show **Paid** if the invoice has a paid date, **Overdue** if it's unpaid and its due date is before the date in `J2`, and **Open** otherwise.",
    concept:
        'Test the paid date first, then the due date, with one IF inside another. `E2=""` is TRUE for an empty cell. In your own sheets, `TODAY()` can take the place of `$J$2`.',
    sheet: "keep",
    start: "G2",
    cells: ["G2", "G3", "G4", "G5", "G6", "G7"],
    hints: [
        "Check the paid column first: if there's a date, the rest doesn't matter.",
        'The second test compares the due date with `$J$2`: `IF(F2<$J$2,"Overdue","Open")`.',
        '`=IF(E2<>"","Paid",IF(F2<$J$2,"Overdue","Open"))` in `G2`, filled down to `G7`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "G2:G7",
            expect: { formula: '=IF(E2<>"","Paid",IF(F2<$J$2,"Overdue","Open"))' },
            formula: true,
            ignoreCase: true,
            changes: [
                { set: { J2: "2026-12-10" }, label: "the date in J2 moved to 10 December" },
                { set: { E3: "2026-11-18" }, label: "INV-302 was paid on 18 November" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show {expected}. Check the paid date before the due date, and lock `$J$2`.",
                },
            },
        },
    ],
    pass: {
        lead: "Two paid, two overdue and two open.",
        detail: "INV-302 and INV-305 are overdue on 20 November.",
    },
    solutions: [
        '=IF(E2<>"","Paid",IF(F2<$J$2,"Overdue","Open"))',
        '=IFS(E2<>"","Paid",F2<$J$2,"Overdue",TRUE,"Open")',
        '=IF(ISNUMBER(E2),"Paid",IF($J$2>F2,"Overdue","Open"))',
    ],
    solution: [
        { do: "enter", cell: "G2", text: '=IF(E2<>"","Paid",IF(F2<$J$2,"Overdue","Open"))' },
        { do: "select", range: "G2:G7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const late: ChallengeStep = {
    format: "challenge",
    title: "Days late",
    task: "In `H2:H7`, show how many days each overdue invoice is past its due date on `J2`. Every other invoice shows 0.",
    sheet: "keep",
    start: "H2",
    cells: ["H2", "H3", "H4", "H5", "H6", "H7"],
    hints: [
        "The days late are the date in `J2` less the due date.",
        "Only overdue invoices count, and column G already says which they are.",
        '`=IF(G2="Overdue",$J$2-F2,0)` in `H2`, filled down to `H7`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "H2:H7",
            expect: { formula: '=IF(AND(E2="",F2<$J$2),$J$2-F2,0)' },
            formula: true,
            changes: [
                { set: { J2: "2026-12-10" }, label: "the date in J2 moved to 10 December" },
                { set: { E6: "2026-11-19" }, label: "INV-305 was paid on 19 November" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Paid and open invoices show 0.",
                },
            },
        },
    ],
    pass: {
        lead: "INV-302 is 20 days late and INV-305 is 4.",
        detail: "Move the date in `J2` and the count goes up with it.",
    },
    solutions: [
        '=IF(G2="Overdue",$J$2-F2,0)',
        '=IF(AND(E2="",F2<$J$2),$J$2-F2,0)',
        '=(G2="Overdue")*($J$2-F2)',
    ],
    solution: [
        { do: "enter", cell: "H2", text: '=IF(G2="Overdue",$J$2-F2,0)' },
        { do: "select", range: "H2:H7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "due-dates-and-overdue",
    title: "Due dates and overdue",
    description: "Work out due dates and flag what's overdue against a date.",
    level: "stretch",
    minutes: 7,
    icon: "flag",
    access: "pro",
    format: "challenge",
    sheet: INVOICES,
    steps: [due, status, late],
});
