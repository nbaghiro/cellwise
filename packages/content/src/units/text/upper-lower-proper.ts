import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const R = (row: number) => String(row);

/** A raw column in A and an empty clean column in B, as an import leaves it. */
function rawSheet(header: readonly [string, string], raw: readonly string[]): SheetSpec {
    const cells: Record<string, string> = { A1: header[0], B1: header[1] };
    raw.forEach((text, i) => (cells[`A${R(i + 2)}`] = text));
    return {
        rows: raw.length + 2,
        cols: 2,
        cells,
        widths: { A: 190, B: 190 },
        headers: ["A1:B1"],
        locked: [`A1:A${R(raw.length + 1)}`, "B1"],
        start: "B2",
    };
}

const NAMES = ["maya chen", "TOMÁS REYES", "grace OKAFOR", "liam byrne", "Ana silva"];
const PROPER_NAMES = ["Maya Chen", "Tomás Reyes", "Grace Okafor", "Liam Byrne", "Ana Silva"];

const names: CleanStep = {
    format: "clean",
    title: "Capitalise the names",
    task: "These names were typed in any case. Put each one in `B` with a capital at the start of every word.",
    concept:
        "**PROPER** capitalises the first letter of each word and lowers the rest. Type the first name yourself and Flash Fill offers the others, or fill `=PROPER(A2)` down.",
    keys: [["Flash Fill", "[[flashFill]]"]],
    sheet: rawSheet(["Name (raw)", "Name"], NAMES),
    source: "A",
    column: "B",
    expected: PROPER_NAMES,
    problems: "every capital is in the wrong place",
    formula: "=PROPER(A2)",
    checks: [{ kind: "value", cells: "B2:B6", expect: PROPER_NAMES }],
    cells: ["B2", "B3", "B4", "B5", "B6"],
    pass: { lead: "Five names in proper case.", detail: "Tomás kept its accent." },
    solution: [
        { do: "enter", cell: "B2", text: "Maya Chen" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const CODES = ["ab-102", "Cd-215", "ef-330", "gH-418", "jk-507"];
const UPPER_CODES = ["AB-102", "CD-215", "EF-330", "GH-418", "JK-507"];

const codes: CleanStep = {
    format: "clean",
    title: "Make the codes capitals",
    task: "Product codes are always written in capitals. Put each code in `B` in upper case.",
    concept: "**UPPER** turns every letter into a capital. Digits and hyphens stay as they are.",
    sheet: rawSheet(["Code (raw)", "Code"], CODES),
    source: "A",
    column: "B",
    expected: UPPER_CODES,
    problems: "some letters are small",
    formula: "=UPPER(A2)",
    checks: [{ kind: "value", cells: "B2:B6", expect: UPPER_CODES }],
    cells: ["B2", "B3", "B4", "B5", "B6"],
    pass: {
        lead: "Every code in capitals.",
        detail: "They'll match the codes in the price list now.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "AB-102" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const email: GuidedStep = {
    format: "guided",
    title: "Build lower-case emails",
    task: "In `C2`, build the email address as **first.last@example.com** in lower case. Then fill it down to `C5`.",
    concept:
        '**LOWER** turns every letter small. Join the parts with `&` and wrap the whole join in LOWER: `LOWER(A2&"."&B2&"@example.com")`.',
    sheet: {
        rows: 6,
        cols: 3,
        cells: {
            A1: "First",
            B1: "Last",
            C1: "Email",
            A2: "Maya",
            B2: "Chen",
            A3: "Omar",
            B3: "Haddad",
            A4: "Grace",
            B4: "Okafor",
            A5: "Liam",
            B5: "Byrne",
        },
        widths: { A: 90, B: 90, C: 230 },
        locked: ["A1:C1", "A2:B5"],
        headers: ["A1:C1"],
        start: "C2",
    },
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "Join the first name, a dot, the last name and `@example.com`, then make it lower case.",
        'The join is `A2&"."&B2&"@example.com"`. Put LOWER round all of it.',
        '`=LOWER(A2&"."&B2&"@example.com")` in `C2`, then fill down to `C5`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "C2:C5",
            functions: ["LOWER"],
            messages: {
                function: {
                    lead: "{cell} doesn't use LOWER.",
                    detail: "The names start with capitals, so the email would too. Wrap the join in LOWER.",
                },
            },
        },
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: '=LOWER(A2&"."&B2&"@example.com")' },
            formula: true,
            changes: [{ set: { A2: "Mei" }, label: "the first name in A2 changed to Mei" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Check the dot and the @.",
                },
            },
        },
    ],
    pass: {
        lead: "maya.chen@example.com.",
        detail: "The names keep their capitals in `A` and `B`.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=LOWER(A2&"."&B2&"@example.com")' },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const apostrophe: PredictStep = {
    format: "predict",
    title: "Where PROPER guesses wrong",
    task: "`A2` holds a name typed in small letters. Read the formula in `B2` before it runs.",
    sheet: {
        rows: 3,
        cols: 2,
        cells: { A1: "Name (raw)", B1: "Name", A2: "siobhán o'brien mcdonald" },
        widths: { A: 210, B: 210 },
        headers: ["A1:B1"],
        start: "B2",
    },
    question: "What does `=PROPER(A2)` return?",
    options: [
        "Siobhán O'brien Mcdonald",
        "Siobhán O'Brien McDonald",
        "Siobhán O'Brien Mcdonald",
        "Siobhán o'brien mcdonald",
    ],
    answer: 2,
    reveal: [["B2", "=PROPER(A2)"]],
    explain:
        "PROPER capitalises any letter that follows something other than a letter, so the B after the apostrophe becomes a capital. It has no rule for names such as McDonald, so check surnames by eye after using it.",
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "upper-lower-proper",
    title: "UPPER, LOWER, PROPER",
    description: "Put text in capitals, small letters or proper case.",
    level: "starter",
    minutes: 6,
    icon: "bold",
    access: "pro",
    format: "clean",
    steps: [names, codes, email, apostrophe],
});
