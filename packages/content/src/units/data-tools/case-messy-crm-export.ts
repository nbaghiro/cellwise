import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { R } from "./orders";

/** Raw name, raw email and company, as the old CRM exported them. */
const CONTACTS: readonly (readonly [string, string, string])[] = [
    ["  priya NAIR", "Priya.Nair@HarbourCafe.com ", "Harbour Café"],
    ["tom becker", "tom@pinedental.com", "Pine Dental"],
    ["LENA FISCHER ", " lena@larkbooks.com", "Lark Books"],
    ["Priya Nair", "priya.nair@harbourcafe.com", "Harbour Café"],
    ["omar  haddad", "omar@quayflorist.com", "Quay Florist"],
    [" Tom Becker", "TOM@pinedental.com", "Pine Dental"],
    ["sara lund", "sara@millbakery.com", "Mill Bakery"],
    ["jon PARK", "jon@northsidegym.com", "Northside Gym"],
];

const NAMES = [
    "Priya Nair",
    "Tom Becker",
    "Lena Fischer",
    "Priya Nair",
    "Omar Haddad",
    "Tom Becker",
    "Sara Lund",
    "Jon Park",
];
const EMAILS = CONTACTS.map(([, email]) => email.trim().toLowerCase());
const LAST = CONTACTS.length + 1;
const rowsOf = (col: string) => CONTACTS.map((_, i) => `${col}${R(i + 2)}`);

const EXPORT: SheetSpec = {
    rows: LAST + 1,
    cols: 8,
    cells: {
        A1: "Name (raw)",
        B1: "Email (raw)",
        C1: "Company",
        D1: "Name",
        E1: "Email",
        F1: "Repeat",
        H1: "Contacts",
        // The apostrophe keeps the stray spaces, as the export had them.
        ...Object.fromEntries(
            CONTACTS.flatMap(([name, email, company], i) => [
                [`A${R(i + 2)}`, `'${name}`],
                [`B${R(i + 2)}`, `'${email}`],
                [`C${R(i + 2)}`, company],
            ]),
        ),
    },
    widths: { A: 110, B: 190, C: 100, D: 105, E: 180, F: 60, G: 16, H: 70 },
    headers: ["A1:F1", "H1"],
    locked: ["A1:F1", `A2:C${R(LAST)}`, "H1"],
    start: "D2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Sort out the export",
    where: "Sheet1!A1",
    minutes: 15,
    text: "A café supplier is moving to a new CRM, and the export from the old one is a mess. Clean the names and emails, find the people who were entered twice, count the real contacts and check how the list will sort. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Clean the data", "eraser"],
        ["Guided build", "footprints"],
        ["Predict", "eye"],
    ],
    layout: "center",
};

const names: CleanStep = {
    format: "clean",
    title: "Fix the names",
    task: "Put each name from `A` in `D`, with normal capitals and single spaces.",
    source: "A",
    column: "D",
    expected: NAMES,
    problems: "spaces at either end and between names, and random capitals",
    formula: "=PROPER(TRIM(A2))",
    checks: [{ kind: "value", cells: `D2:D${R(LAST)}`, expect: NAMES }],
    cells: rowsOf("D"),
    pass: { lead: "Eight clean names." },
    solution: [
        { do: "enter", cell: "D2", text: NAMES[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const emails: CleanStep = {
    format: "clean",
    title: "Clean the emails",
    task: "Put each email from `B` in `E`, in lower case with no spaces around it.",
    sheet: "keep",
    start: "E2",
    source: "B",
    column: "E",
    expected: EMAILS,
    problems: "spaces at either end and capitals",
    formula: "=LOWER(TRIM(B2))",
    checks: [{ kind: "value", cells: `E2:E${R(LAST)}`, expect: EMAILS }],
    cells: rowsOf("E"),
    pass: { lead: "Eight clean emails.", detail: "Two of them now appear twice." },
    solution: [
        { do: "enter", cell: "E2", text: EMAILS[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const repeats: GuidedStep = {
    format: "guided",
    title: "Find the repeats",
    task: "In `F2:F9`, show TRUE when the email in `E` has already appeared higher up the list, and FALSE the first time it appears.",
    sheet: "keep",
    start: "F2",
    cells: rowsOf("F"),
    checks: [
        {
            kind: "value",
            cells: `F2:F${R(LAST)}`,
            expect: { formula: "=COUNTIF($E$2:E2,E2)>1" },
            formula: true,
            changes: [
                { set: { E8: "jon@northsidegym.com" }, label: "Sara's email changed to Jon's" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Only the second and later appearances should be TRUE. Count from `$E$2` down to the current row.",
                },
            },
        },
    ],
    pass: { lead: "Rows 5 and 7 repeat earlier contacts." },
    solution: [
        { do: "enter", cell: "F2", text: "=COUNTIF($E$2:E2,E2)>1" },
        { do: "select", range: `F2:F${R(LAST)}` },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const count: GuidedStep = {
    format: "guided",
    title: "Count the real contacts",
    task: "In `H2`, count the contacts that aren't repeats.",
    sheet: "keep",
    start: "H2",
    cells: ["H2"],
    checks: [
        {
            kind: "value",
            cells: "H2",
            expect: { formula: `=COUNTIF(F2:F${R(LAST)},FALSE)` },
            formula: true,
            changes: [{ set: { F3: true }, label: "Tom's first row was marked as a repeat" }],
        },
    ],
    pass: {
        lead: "Six real contacts.",
        detail: "Remove Duplicates on the Email column would leave the same six rows.",
    },
    solution: [{ do: "enter", cell: "H2", text: `=COUNTIF(F2:F${R(LAST)},FALSE)` }],
};

const sorted: PredictStep = {
    format: "predict",
    title: "Check the sort",
    task: "You remove the two repeat rows, then sort the six contacts by Company from A to Z.",
    sheet: "keep",
    question: "Whose row is fourth from the top, in row 5?",
    options: ["Lena Fischer", "Jon Park", "Sara Lund", "Tom Becker"],
    answer: 1,
    explain:
        "From A to Z the companies run Harbour Café, Lark Books, Mill Bakery, Northside Gym, Pine Dental and Quay Florist. Northside Gym is fourth, and that's Jon Park.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "case-messy-crm-export",
    title: "Case: Messy CRM export",
    description: "A timed case on a real export.",
    level: "stretch",
    minutes: 15,
    icon: "contact",
    access: "pro",
    format: "case",
    sheet: EXPORT,
    steps: [intro, names, emails, repeats, count, sorted],
});
