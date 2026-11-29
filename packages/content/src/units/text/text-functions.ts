import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** Contacts as one export column: a name and an email in angle brackets. */
const CONTACTS: SheetSpec = {
    rows: 6,
    cols: 4,
    cells: {
        A1: "Contact",
        B1: "Email",
        C1: "User",
        D1: "Domain",
        A2: "Maya Chen <maya@northwind.example>",
        A3: "Tomás Reyes <t.reyes@fabrikam.example>",
        A4: "Grace Okafor <grace.okafor@contoso.example>",
        A5: "Liam Byrne <liam@northwind.example>",
    },
    widths: { A: 300, B: 220, C: 110, D: 160 },
    locked: ["A1:D1", "A2:A5"],
    headers: ["A1:D1"],
    start: "B2",
};

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const email: ChallengeStep = {
    format: "challenge",
    title: "The email between the brackets",
    task: "In `B2:B5`, take the email address out of each contact, without the angle brackets.",
    concept:
        '**TEXTAFTER** returns what comes after a delimiter and **TEXTBEFORE** what comes before it. Nest them to take the text between two delimiters: `TEXTBEFORE(TEXTAFTER(A2,"<"),">")`.',
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "Everything after `<` and before `>` is the email.",
        'Take the text after `"<"` with TEXTAFTER, then the text before `">"` with TEXTBEFORE.',
        '`=TEXTBEFORE(TEXTAFTER(A2,"<"),">")` in `B2`, filled down to `B5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=TEXTBEFORE(TEXTAFTER(A2,"<"),">")' },
            formula: true,
            changes: [
                {
                    set: { A2: "Maya Chen-Ross <mcr@northwind.example>" },
                    label: "the contact in A2 changed to Maya Chen-Ross <mcr@northwind.example>",
                    tip: "Find the brackets rather than counting characters, so a longer name still works.",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}, with no brackets or spaces.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=TEXTBEFORE(TEXTAFTER(A2,"<"),">")',
        '=MID(A2,FIND("<",A2)+1,FIND(">",A2)-FIND("<",A2)-1)',
        '=SUBSTITUTE(TEXTAFTER(A2,"<"),">","")',
    ],
    solution: [
        { do: "enter", cell: "B2", text: '=TEXTBEFORE(TEXTAFTER(A2,"<"),">")' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const EMAILS = {
    B2: '=TEXTBEFORE(TEXTAFTER(A2,"<"),">")',
    B3: '=TEXTBEFORE(TEXTAFTER(A3,"<"),">")',
    B4: '=TEXTBEFORE(TEXTAFTER(A4,"<"),">")',
    B5: '=TEXTBEFORE(TEXTAFTER(A5,"<"),">")',
};

const user: ChallengeStep = {
    format: "challenge",
    title: "The part before the @",
    task: "In `C2:C5`, take the user name from each email in `B`: everything before the @.",
    sheet: { ...CONTACTS, cells: { ...CONTACTS.cells, ...EMAILS }, start: "C2" },
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "The @ is the delimiter.",
        'TEXTBEFORE with `"@"` as the delimiter.',
        '`=TEXTBEFORE(B2,"@")` in `C2`, filled down to `C5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: '=TEXTBEFORE(B2,"@")' },
            formula: true,
            changes: [
                {
                    set: { A3: "Tomás Reyes <tomas.reyes@fabrikam.example>" },
                    label: "Tomás's email changed to tomas.reyes@fabrikam.example",
                },
            ],
        },
    ],
    pass: SOLVED,
    solutions: ['=TEXTBEFORE(B2,"@")', '=LEFT(B2,FIND("@",B2)-1)'],
    solution: [
        { do: "enter", cell: "C2", text: '=TEXTBEFORE(B2,"@")' },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const domain: ChallengeStep = {
    format: "challenge",
    title: "The part after the @",
    task: "In `D2:D5`, take the domain from each email in `B`: everything after the @.",
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "This time you want what comes after the delimiter.",
        'TEXTAFTER with `"@"` as the delimiter.',
        '`=TEXTAFTER(B2,"@")` in `D2`, filled down to `D5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: '=TEXTAFTER(B2,"@")' },
            formula: true,
            changes: [
                {
                    set: { A4: "Grace Okafor <grace@tailspin.example>" },
                    label: "Grace's email changed to grace@tailspin.example",
                },
            ],
        },
    ],
    pass: SOLVED,
    solutions: [
        '=TEXTAFTER(B2,"@")',
        '=RIGHT(B2,LEN(B2)-FIND("@",B2))',
        '=MID(B2,FIND("@",B2)+1,99)',
    ],
    solution: [
        { do: "enter", cell: "D2", text: '=TEXTAFTER(B2,"@")' },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const fileName: ChallengeStep = {
    format: "challenge",
    title: "The last part of a path",
    task: "Each path in `A` has a different number of folders. In `B2:B5`, take just the file name, such as **sales.xlsx**.",
    concept:
        "TEXTAFTER takes a third argument: which copy of the delimiter to use. A negative number counts from the end, so `-1` means the last one.",
    sheet: {
        rows: 6,
        cols: 2,
        cells: {
            A1: "Path",
            B1: "File",
            A2: "reports/2026/q4/sales.xlsx",
            A3: "budget.xlsx",
            A4: "shared/hr/rota-december.xlsx",
            A5: "archive/2025/clients/old/contacts.csv",
        },
        widths: { A: 300, B: 180 },
        headers: ["A1:B1"],
        locked: ["A1:A5", "B1"],
        start: "B2",
    },
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "You want what comes after the last `/`, however many there are.",
        "Give TEXTAFTER `-1` as the instance. One path has no `/` at all, so tell it what to return then.",
        '`=TEXTAFTER(A2,"/",-1,,,A2)` in `B2`, filled down to `B5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=TEXTAFTER(A2,"/",-1,,,A2)' },
            formula: true,
            changes: [
                {
                    set: { A2: "reports/2027/q1/forecast.xlsx" },
                    label: "the path in A2 changed to reports/2027/q1/forecast.xlsx",
                },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "There's no `/` in that path. TEXTAFTER's sixth argument says what to return when the delimiter isn't found.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=TEXTAFTER(A2,"/",-1,,,A2)',
        '=IFERROR(TEXTAFTER(A2,"/",-1),A2)',
        '=REGEXEXTRACT(A2,"[^/]+$")',
    ],
    solution: [
        { do: "enter", cell: "B2", text: '=TEXTAFTER(A2,"/",-1,,,A2)' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "text-functions",
    title: "Text functions",
    description: "Take the text before or after a delimiter with TEXTBEFORE and TEXTAFTER.",
    level: "core",
    minutes: 8,
    icon: "type",
    access: "pro",
    format: "challenge",
    sheet: CONTACTS,
    steps: [email, user, domain, fileName],
});
