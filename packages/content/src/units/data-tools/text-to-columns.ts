import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { R } from "./orders";

const PEOPLE = [
    "Okafor, Ngozi",
    "Lindqvist, Erik",
    "Tanaka, Yui",
    "Moreau, Claire",
    "Silva, Rafael",
];
const LAST_NAMES = ["Okafor", "Lindqvist", "Tanaka", "Moreau", "Silva"];
const FIRST_NAMES = ["Ngozi", "Erik", "Yui", "Claire", "Rafael"];

const CODES = ["SKU-1042-BLK", "SKU-0877-WHT", "SKU-1310-RED", "SKU-0095-BLK", "SKU-2204-GRN"];
const STYLES = [1042, 877, 1310, 95, 2204];

const rows = (n: number) => Array.from({ length: n }, (_, i) => i + 2);

/** "Last, First" in one column, to be split into two. */
const NAMES: SheetSpec = {
    rows: PEOPLE.length + 2,
    cols: 3,
    cells: {
        A1: "Contact",
        B1: "Last name",
        C1: "First name",
        ...Object.fromEntries(PEOPLE.map((p, i) => [`A${R(i + 2)}`, p])),
    },
    widths: { A: 160, B: 110, C: 110 },
    headers: ["A1:C1"],
    locked: [`A1:A${R(PEOPLE.length + 1)}`, "B1:C1"],
    start: "B2",
};

const last: CleanStep = {
    format: "clean",
    title: "Split off the last name",
    task: "Column `A` holds `Last, First`. Put the last name in `B`.",
    concept:
        "Data > Text to Columns splits a column at a delimiter, such as a comma, in one go. Flash Fill and `TEXTBEFORE` do the same here, and a formula keeps working when new rows arrive.",
    source: "A",
    column: "B",
    expected: LAST_NAMES,
    problems: "two names in one cell, with a comma between them",
    formula: '=TEXTBEFORE(A2,",")',
    checks: [{ kind: "value", cells: "B2:B6", expect: LAST_NAMES }],
    cells: rows(5).map((r) => `B${R(r)}`),
    pass: { lead: "Five last names.", detail: "Everything before the comma." },
    solution: [
        { do: "enter", cell: "B2", text: LAST_NAMES[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const first: CleanStep = {
    format: "clean",
    title: "And the first name",
    task: "Put the first name in `C`, without the space after the comma.",
    sheet: "keep",
    start: "C2",
    source: "A",
    column: "C",
    expected: FIRST_NAMES,
    problems: "the first name comes after a comma and a space",
    formula: '=TRIM(TEXTAFTER(A2,","))',
    checks: [{ kind: "value", cells: "C2:C6", expect: FIRST_NAMES }],
    cells: rows(5).map((r) => `C${R(r)}`),
    pass: {
        lead: "Two clean columns.",
        detail: "Text to Columns would leave a space at the start of each first name. `TRIM` removes it.",
    },
    solution: [
        { do: "enter", cell: "C2", text: FIRST_NAMES[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

/** Product codes with the style number in the middle. */
const SKUS: SheetSpec = {
    rows: CODES.length + 2,
    cols: 2,
    cells: {
        A1: "Code",
        B1: "Style",
        // The apostrophe keeps the codes as text, as an import would.
        ...Object.fromEntries(CODES.map((c, i) => [`A${R(i + 2)}`, `'${c}`])),
    },
    widths: { A: 150, B: 90 },
    headers: ["A1:B1"],
    locked: [`A1:A${R(CODES.length + 1)}`, "B1"],
    start: "B2",
};

const style: CleanStep = {
    format: "clean",
    title: "Take out the style number",
    task: "Each code is `SKU-style-colour`. Put the style number in `B` as a number, so it can be looked up in a price list.",
    sheet: SKUS,
    start: "B2",
    source: "A",
    column: "B",
    expected: STYLES,
    problems: "the number sits between two hyphens, and it's text until it's converted",
    formula: '=VALUE(TEXTBEFORE(TEXTAFTER(A2,"-"),"-"))',
    checks: [{ kind: "value", cells: "B2:B6", expect: STYLES }],
    cells: rows(5).map((r) => `B${R(r)}`),
    pass: {
        lead: "Five style numbers.",
        detail: "They're numbers now, so 0877 became 877. That's what Text to Columns does too, unless you set the column to Text.",
    },
    solution: [
        { do: "enter", cell: "B2", text: String(STYLES[0] ?? "") },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const overwrite: PredictStep = {
    format: "predict",
    title: "What's to the right",
    task: "Back on the contacts. Suppose `B` and `C` already held phone numbers and emails, and you run Text to Columns on `A` with a comma as the delimiter.",
    sheet: NAMES,
    question: "Where do the split names go?",
    options: [
        "Into B and C, replacing what was there, after Excel asks",
        "Into new columns that Excel inserts",
        "Into the first empty columns to the right",
    ],
    answer: 0,
    explain:
        "Text to Columns writes into the columns next to the source and asks before replacing anything. Insert empty columns first, or set a different Destination in the last step of the wizard.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "text-to-columns",
    title: "Text to Columns",
    description: "Split one column into several.",
    level: "core",
    minutes: 6,
    icon: "columns-3",
    access: "pro",
    format: "clean",
    sheet: NAMES,
    steps: [last, first, style, overwrite],
});
