import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const NAMES = [
    "Maya Chen",
    "Tomás Reyes",
    "Grace Okafor",
    "Liam Byrne",
    "Ana Silva",
    "Kenji Watanabe",
];

/** A sign-up export from a website form, untouched. */
const LIST: SheetSpec = {
    sheets: [
        {
            name: "List",
            cells: {
                A1: "Name (raw)",
                B1: "Email (raw)",
                C1: "Location",
                D1: "Name",
                E1: "Email",
                F1: "City",
                G1: "Greeting",
                H1: "Valid email",
                A2: "  maya CHEN",
                B2: " Maya.Chen@Example.com",
                C2: "Lisbon, Portugal",
                A3: "tomás reyes ",
                B3: "TOMAS.REYES@EXAMPLE.COM ",
                C3: "Madrid, Spain",
                A4: "GRACE  okafor",
                B4: "grace.okafor@example.com",
                C4: "Lagos, Nigeria",
                A5: "liam byrne",
                B5: "Liam.Byrne@example",
                C5: "Dublin, Ireland",
                A6: " Ana Silva",
                B6: "  ana.silva@Example.com",
                C6: "Porto, Portugal",
                A7: "kenji WATANABE  ",
                B7: "kenji.watanabe@example.com",
                C7: "Osaka, Japan",
            },
        },
    ],
    rows: 8,
    cols: 8,
    widths: { A: 140, B: 210, C: 130, D: 130, E: 210, F: 90, G: 110, H: 100 },
    locked: ["A1:H1", "A2:C7"],
    headers: ["A1:H1"],
    start: "D2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Mailing list",
    where: "List!A1",
    minutes: 15,
    text: "A shop exported its newsletter sign-ups, and the list needs tidying before the next send. Clean the names and emails, pull out each city, write a greeting and flag the emails that can't be right. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Clean the data", "eraser"],
        ["Guided build", "footprints"],
        ["Challenge", "flask-conical"],
    ],
    layout: "center",
};

const names: CleanStep = {
    format: "clean",
    title: "Clean the names",
    task: "Put each name in `D` with no extra spaces and a capital at the start of each word.",
    source: "A",
    column: "D",
    expected: NAMES,
    problems: "extra spaces and capitals in the wrong places",
    formula: "=PROPER(TRIM(A2))",
    checks: [{ kind: "value", cells: "D2:D7", expect: NAMES }],
    cells: ["D2", "D3", "D4", "D5", "D6", "D7"],
    pass: { lead: "Six clean names." },
    solution: [
        { do: "enter", cell: "D2", text: "Maya Chen" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const emails: GuidedStep = {
    format: "guided",
    title: "Clean the emails",
    task: "In `E2:E7`, write each email in lower case with no spaces at either end.",
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6", "E7"],
    checks: [
        {
            kind: "value",
            cells: "E2:E7",
            expect: { formula: "=LOWER(TRIM(B2))" },
            formula: true,
            changes: [
                {
                    set: { B3: " T.Reyes@Example.com" },
                    label: "Tomás's email changed to T.Reyes@Example.com",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}: lower case, with the spaces at the ends removed.",
                },
            },
        },
    ],
    pass: { lead: "Six emails in lower case." },
    solution: [
        { do: "enter", cell: "E2", text: "=LOWER(TRIM(B2))" },
        { do: "select", range: "E2:E7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const cities: GuidedStep = {
    format: "guided",
    title: "Pull out the city",
    task: "In `F2:F7`, take the city from each location: everything before the comma.",
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5", "F6", "F7"],
    checks: [
        {
            kind: "value",
            cells: "F2:F7",
            expect: { formula: '=TEXTBEFORE(C2,",")' },
            formula: true,
            changes: [
                {
                    set: { C4: "Abuja, Nigeria" },
                    label: "Grace's location changed to Abuja, Nigeria",
                    tip: "Find the comma rather than counting characters, so cities of any length work.",
                },
            ],
        },
    ],
    pass: { lead: "Six cities, two of them in Portugal." },
    solution: [
        { do: "enter", cell: "F2", text: '=TEXTBEFORE(C2,",")' },
        { do: "select", range: "F2:F7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const greeting: ChallengeStep = {
    format: "challenge",
    title: "Write the greeting",
    task: "In `G2:G7`, write a greeting with the first name from `D`, such as **Hi Maya,** with the comma.",
    sheet: "keep",
    start: "G2",
    cells: ["G2", "G3", "G4", "G5", "G6", "G7"],
    checks: [
        {
            kind: "value",
            cells: "G2:G7",
            expect: { formula: '="Hi "&TEXTBEFORE(D2," ")&","' },
            formula: true,
            changes: [{ set: { D2: "Mei Chen" }, label: "the name in D2 changed to Mei Chen" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}: Hi, a space, the first name and a comma.",
                },
            },
        },
    ],
    pass: {
        lead: "Solved, and it holds up with changed inputs.",
        detail: "Compare your formula with the other solutions below.",
    },
    solutions: [
        '="Hi "&TEXTBEFORE(D2," ")&","',
        '="Hi "&LEFT(D2,FIND(" ",D2)-1)&","',
        '=CONCAT("Hi ",TEXTBEFORE(D2," "),",")',
    ],
    solution: [
        { do: "enter", cell: "G2", text: '="Hi "&TEXTBEFORE(D2," ")&","' },
        { do: "select", range: "G2:G7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const valid: GuidedStep = {
    format: "guided",
    title: "Flag the bad emails",
    task: 'In `H2:H7`, show TRUE when the clean email has an @ followed later by a dot, and FALSE when it doesn\'t. The pattern `"@.+\\."` describes that.',
    sheet: "keep",
    start: "H2",
    cells: ["H2", "H3", "H4", "H5", "H6", "H7"],
    checks: [
        {
            kind: "value",
            cells: "H2:H7",
            expect: { formula: '=REGEXTEST(E2,"@.+\\.")' },
            formula: true,
            changes: [
                {
                    set: { B5: "liam.byrne@example.ie" },
                    label: "Liam's email was corrected to liam.byrne@example.ie",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Test the clean email in column `E`.",
                },
            },
        },
    ],
    pass: {
        lead: "One email to check: Liam's has no dot after the @.",
        detail: "That's the case.",
    },
    solution: [
        { do: "enter", cell: "H2", text: '=REGEXTEST(E2,"@.+\\.")' },
        { do: "select", range: "H2:H7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "case-mailing-list",
    title: "Case: Mailing list",
    description: "A timed case on a newsletter sign-up list.",
    level: "stretch",
    minutes: 15,
    icon: "send",
    access: "pro",
    format: "case",
    sheet: LIST,
    steps: [intro, names, emails, cities, greeting, valid],
});
