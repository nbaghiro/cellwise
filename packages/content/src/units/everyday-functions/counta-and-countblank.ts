import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** Sign-ups for a workshop, with some emails and payments still missing. */
const SIGNUPS: SheetSpec = {
    rows: 10,
    cols: 6,
    cells: {
        A1: "Name",
        B1: "Email",
        C1: "Paid",
        A2: "Ana",
        B2: "ana@example.com",
        C2: 15,
        A3: "Ben",
        A4: "Chloe",
        B4: "chloe@example.com",
        C3: 15,
        A5: "Dev",
        B5: "dev@example.com",
        C5: 15,
        A6: "Elif",
        A7: "Femi",
        B7: "femi@example.com",
        C7: 15,
        A8: "Gus",
        B8: "gus@example.com",
        C8: 15,
        A9: "Hana",
        B9: "hana@example.com",
        E1: "Signed up",
        E2: "Emails missing",
        E3: "Not paid",
    },
    formats: Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9].map((r) => [`C${R(r)}`, cur])),
    widths: { B: 150, E: 120 },
    locked: ["A1:C9", "E1:E3"],
    headers: ["A1:C1"],
    start: "F1",
};

const signedUp: GuidedStep = {
    format: "guided",
    title: "Count the names",
    task: "In `F1`, count how many people signed up.",
    concept:
        "**COUNT** only counts numbers, and names are text. **COUNTA** counts every cell that isn't empty, whatever it holds.",
    start: "F1",
    cells: ["F1"],
    hints: [
        "You're counting text, so COUNT won't see the names.",
        "Use COUNTA on the names in `A2:A9`.",
        "`=COUNTA(A2:A9)` in `F1`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F1",
            expect: { formula: "=COUNTA(A2:A9)" },
            formula: true,
            changes: [{ set: { A5: null }, label: "Dev's name was deleted" }],
            messages: {
                wrong: {
                    lead: "`F1` shows {value}.",
                    detail: "COUNT only counts numbers. Use COUNTA on `A2:A9`.",
                },
            },
        },
    ],
    pass: { lead: "8 people signed up.", detail: "COUNTA counted the names, which COUNT skips." },
    solution: [{ do: "enter", cell: "F1", text: "=COUNTA(A2:A9)" }],
};

const missingEmails: GuidedStep = {
    format: "guided",
    title: "Find the gaps",
    task: "In `F2`, count how many people have no email address yet.",
    concept: "**COUNTBLANK** counts the empty cells in a range.",
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        "The emails are in column B, next to each name.",
        "COUNTBLANK takes one range: `B2:B9`.",
        "`=COUNTBLANK(B2:B9)` in `F2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2",
            expect: { formula: "=COUNTBLANK(B2:B9)" },
            formula: true,
            changes: [{ set: { B3: "ben@example.com" }, label: "Ben added his email" }],
            messages: {
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: "Count the empty cells in `B2:B9`. The answer is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Ben and Elif have no email yet." },
    solution: [{ do: "enter", cell: "F2", text: "=COUNTBLANK(B2:B9)" }],
};

const notPaid: GuidedStep = {
    format: "guided",
    title: "Who still owes",
    task: "In `F3`, count how many people haven't paid.",
    sheet: "keep",
    start: "F3",
    cells: ["F3"],
    hints: [
        "An unpaid row has nothing in column C.",
        "Use COUNTBLANK on `C2:C9`.",
        "`=COUNTBLANK(C2:C9)` in `F3`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F3",
            expect: { formula: "=COUNTBLANK(C2:C9)" },
            formula: true,
            changes: [{ set: { C4: 15 }, label: "Chloe paid $15.00" }],
            messages: {
                wrong: {
                    lead: "`F3` shows {value}.",
                    detail: "Count the empty cells in `C2:C9`. The answer is {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "Three people haven't paid.",
        detail: "When a payment is entered, the count drops on its own.",
    },
    solution: [{ do: "enter", cell: "F3", text: "=COUNTBLANK(C2:C9)" }],
};

export default defineExercise({
    slug: "counta-and-countblank",
    title: "COUNTA and COUNTBLANK",
    description: "Count the cells that are filled in and the ones that aren't.",
    level: "starter",
    minutes: 5,
    icon: "square-dashed",
    access: "pro",
    format: "guided",
    sheet: SIGNUPS,
    steps: [signedUp, missingEmails, notPaid],
});
