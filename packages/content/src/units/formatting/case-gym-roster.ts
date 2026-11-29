import type { SheetSpec } from "@cellwise/exercises";
import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { CellStyle, FormatStep } from "@cellwise/exercises/formats/format";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const ROWS = [2, 3, 4, 5, 6, 7];
const R = (row: number) => String(row);

/** A gym's members: monthly fee, discount, visits this year and the date they joined. */
const ROSTER: SheetSpec = {
    rows: 8,
    cols: 6,
    cells: {
        A1: "Member",
        B1: "Fee",
        C1: "Discount",
        D1: "Visits",
        E1: "Joined",
        F1: "Member since",
        A2: "Ana Petrova",
        B2: 45,
        C2: 0.1,
        D2: 148,
        E2: 45292,
        A3: "Ben Okafor",
        B3: 39,
        C3: 0,
        D3: 0,
        E3: 45383,
        A4: "Chen Wei",
        B4: 52,
        C4: 0.15,
        D4: 96,
        E4: 45444,
        A5: "Dee Larsen",
        B5: 45,
        C5: 0.05,
        D5: 0,
        E5: 45536,
        A6: "Eli Haddad",
        B6: 39,
        C6: 0.2,
        D6: 210,
        E6: 45597,
        A7: "Fatima Noor",
        B7: 52,
        C7: 0,
        D7: 61,
        E7: 45658,
    },
    formats: Object.fromEntries(ROWS.map((r) => [`E${R(r)}`, { number: "date" }])),
    widths: { A: 110, E: 110, F: 120 },
    start: "A1",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Gym roster",
    where: "Sheet1!A1",
    minutes: 15,
    text: "A gym manager has exported the members list and wants it ready to share. Format it, add a column that says when each member joined, read a custom format and mark the cells the manager updates. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Format to match", "paintbrush"],
        ["Guided build", "footprints"],
        ["Predict", "eye"],
        ["Choice", "list-checks"],
    ],
    layout: "center",
};

const TARGET: Readonly<Record<string, CellStyle>> = {
    ...Object.fromEntries(["A1", "B1", "C1", "D1", "E1", "F1"].map((a) => [a, { bold: true }])),
    ...Object.fromEntries(
        ROWS.flatMap((r): [string, CellStyle][] => [
            [`B${R(r)}`, { number: "currency" }],
            [`C${R(r)}`, { number: "percent" }],
            [`E${R(r)}`, { number: "date" }],
        ]),
    ),
};

const ready = {
    lead: "The roster matches the target.",
    detail: "Fees read as money and discounts as percentages.",
};

const look: FormatStep = {
    format: "format",
    title: "Format the roster",
    task: "Make `A1:F7` match the target: bold headers, fees as currency and discounts as percentages.",
    compare: "A1:F7",
    target: TARGET,
    keys: [
        ["Bold", "[[bold]]"],
        ["Currency", "[[currency]]"],
        ["Percent", "[[percent]]"],
    ],
    checks: [
        { kind: "format", cells: "A1:F1", bold: true },
        { kind: "format", cells: "B2:B7", number: "currency" },
        { kind: "format", cells: "C2:C7", number: "percent" },
    ],
    done: ready,
    pass: ready,
    solution: [
        { do: "select", range: "A1:F1" },
        { do: "keys", shortcut: "bold" },
        { do: "select", range: "B2:B7" },
        { do: "keys", shortcut: "currency" },
        { do: "select", range: "C2:C7" },
        { do: "keys", shortcut: "percent" },
    ],
};

const since: GuidedStep = {
    format: "guided",
    title: "Member since",
    task: "In `F2:F7`, show the month and year each member joined, such as **Jan 2024**. Use TEXT with a date code so it follows the date in column E.",
    sheet: "keep",
    start: "F2",
    cells: ROWS.map((r) => `F${R(r)}`),
    checks: [
        {
            kind: "value",
            cells: "F2:F7",
            expect: { formula: '=TEXT(E2,"mmm yyyy")' },
            formula: true,
            changes: [{ set: { E2: 45200 }, label: "Ana's join date changed to 1 Oct 2023" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show the short month and the year, {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Ana has been a member since Jan 2024." },
    solution: [
        { do: "enter", cell: "F2", text: '=TEXT(E2,"mmm yyyy")' },
        { do: "select", range: "F2:F7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const NONE_CODE = '0;-0;"None"';

const noVisits: PredictStep = {
    format: "predict",
    title: "Members who haven't been",
    task: `The manager wants zero visits to read as a word. \`C2\` will show Ben's visits in \`B2\` through \`${NONE_CODE}\`.`,
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Member", B1: "Visits", C1: `'${NONE_CODE}`, A2: "Ben Okafor", B2: 0 },
        widths: { A: 110, C: 120 },
        headers: ["A1:C1"],
        start: "C2",
    },
    question: "What does `C2` show?",
    options: ["0", "None", "Nothing", "-0"],
    answer: 1,
    reveal: [["C2", `=TEXT(B2,"${NONE_CODE.replace(/"/g, '""')}")`]],
    explain:
        "The third section is for zero, and it shows the word in quotes. The cell still holds 0, so the visits still add up.",
    solution: [{ do: "press", key: "2" }],
};

const ROSTER_ROWS = [
    ["Member", "Fee", "Discount", "Since"],
    ["Ana", "$45.00", "10%", "Jan 2024"],
    ["Ben", "$39.00", "0%", "Apr 2024"],
];

const inputs: ChoiceStep = {
    format: "choice",
    title: "Mark what the manager changes",
    cols: 3,
    task: "Each month the manager updates fees and discounts. Member since is worked out by formulas. You'll give the cells the manager types into the Input style.",
    question: "Which cells get the Input style?",
    options: [
        {
            label: "Fee and Discount",
            visual: { kind: "range", rows: ROSTER_ROWS, highlight: [1, 1, 2, 2] },
            why: "The manager types fees and discounts, so they're the inputs.",
        },
        {
            label: "Member since",
            visual: { kind: "range", rows: ROSTER_ROWS, highlight: [1, 3, 2, 3], color: 2 },
            why: "Those cells hold formulas. Marking them as inputs invites someone to type over them.",
        },
        {
            label: "The headers",
            visual: { kind: "range", rows: ROSTER_ROWS, highlight: [0, 0, 0, 3], color: 3 },
            why: "Headers label the columns. They take a heading style, not Input.",
        },
    ],
    answer: 0,
    explain:
        "Input marks the cells that change by hand. Formulas and headers keep their own look, so the manager can see at a glance where to type.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "case-gym-roster",
    title: "Case: Gym roster",
    description: "A timed case on a members list.",
    level: "stretch",
    minutes: 15,
    icon: "dumbbell",
    access: "free",
    format: "case",
    sheet: ROSTER,
    steps: [intro, look, since, noVisits, inputs],
});
