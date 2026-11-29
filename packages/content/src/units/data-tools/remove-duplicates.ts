import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { R } from "./orders";

const RAW = [
    "ana.ruiz@harbourcafe.com",
    "Ben.Ode@pinedental.com ",
    " chen@northsidegym.com",
    "ANA.RUIZ@harbourcafe.com",
    "dee@larkbooks.com",
    "ben.ode@pinedental.com",
    "eli@quayflorist.com",
    "Dee@LarkBooks.com ",
    "fay@harbourcafe.com",
    "chen@northsidegym.com",
];

const CLEAN = RAW.map((email) => email.trim().toLowerCase());
const LAST = RAW.length + 1;

/** Sign-up emails from two forms, with stray spaces and capitals. */
const EMAILS: SheetSpec = {
    rows: LAST + 1,
    cols: 3,
    cells: {
        A1: "Email (raw)",
        B1: "Email",
        C1: "Seen",
        // The apostrophe keeps the leading spaces, as an import would.
        ...Object.fromEntries(RAW.map((email, i) => [`A${R(i + 2)}`, `'${email}`])),
    },
    widths: { A: 210, B: 230, C: 60 },
    headers: ["A1:C1"],
    locked: [`A1:A${R(LAST)}`, "B1:C1"],
    start: "B2",
};

const match: CleanStep = {
    format: "clean",
    title: "Make the emails match",
    task: "Some emails appear twice, but stray spaces hide it. Put each email in `B` in lower case with no spaces around it.",
    concept:
        "Remove Duplicates ignores capitals but not spaces, so `chen@northsidegym.com` and the same address with a space in front count as two people.",
    source: "A",
    column: "B",
    expected: CLEAN,
    problems: "spaces before and after some emails, and capitals in others",
    formula: "=LOWER(TRIM(A2))",
    checks: [{ kind: "value", cells: `B2:B${R(LAST)}`, expect: CLEAN }],
    cells: CLEAN.map((_, i) => `B${R(i + 2)}`),
    pass: {
        lead: "Ten clean emails.",
        detail: "Now the repeats are spelled the same way, so Excel can see them.",
    },
    solution: [
        { do: "enter", cell: "B2", text: CLEAN[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const seen: GuidedStep = {
    format: "guided",
    title: "Mark the repeats",
    task: "In `C2:C11`, count how many times each email has appeared so far, from the top down to that row.",
    concept:
        "Lock only the start of the range: `COUNTIF($B$2:B2,B2)`. As you fill down, the range grows by a row, so the first time an email appears it shows 1 and every repeat shows 2 or more.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "C2",
    cells: CLEAN.map((_, i) => `C${R(i + 2)}`),
    hints: [
        "Count `B2` in a range that starts at `B2` and ends on the current row.",
        "`=COUNTIF($B$2:B2,B2)`. Only the first `B2` in the range is locked.",
        "`=COUNTIF($B$2:B2,B2)` in `C2`, then select `C2:C11` and press [[fillDown]].",
    ],
    checks: [
        { kind: "formula", cells: "C2:C11", functions: ["COUNTIF"] },
        {
            kind: "value",
            cells: "C2:C11",
            expect: { formula: "=COUNTIF($B$2:B2,B2)" },
            formula: true,
            changes: [
                { set: { B3: "ana.ruiz@harbourcafe.com" }, label: "B3 changed to Ana's email" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should count that row's email from `B2` down to its own row, which gives {expected}. Check that only the start of the range has $ signs.",
                },
            },
        },
    ],
    pass: {
        lead: "Four repeats, each marked 2.",
        detail: "Filter column C to 2 and you can check them before anything is deleted.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=COUNTIF($B$2:B2,B2)" },
        { do: "select", range: "C2:C11" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const left: PredictStep = {
    format: "predict",
    title: "Keep the first copy",
    task: "You select the table and choose Data > Remove Duplicates, with only the **Email** column ticked.",
    sheet: "keep",
    question: "How many rows of emails are left?",
    answer: 6,
    explain:
        "Remove Duplicates keeps the first row for each email and deletes the rest, the four rows marked 2. On the raw column it would find just one repeat, because the spaces make the others look different.",
    solution: [{ do: "type", text: "6" }],
};

export default defineExercise({
    slug: "remove-duplicates",
    title: "Remove duplicates",
    description: "Keep one of each.",
    level: "starter",
    minutes: 6,
    icon: "copy-x",
    access: "pro",
    format: "clean",
    sheet: EMAILS,
    steps: [match, seen, left],
});
