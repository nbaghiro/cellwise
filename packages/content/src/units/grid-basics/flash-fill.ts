import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const FULL = ["Amara Okafor", "Jonas Berg", "Priya Nair", "Tomás Silva", "Wen Li"];
const FIRST = ["Amara", "Jonas", "Priya", "Tomás", "Wen"];
const LAST = ["Okafor", "Berg", "Nair", "Silva", "Li"];
const R = (i: number) => String(i + 2);

const SPLIT: SheetSpec = {
    rows: 7,
    cols: 2,
    cells: {
        A1: "Full name",
        B1: "First name",
        ...Object.fromEntries(FULL.map((n, i) => [`A${R(i)}`, n])),
    },
    widths: { A: 160, B: 140 },
    locked: ["A1:A6", "B1"],
    headers: ["A1:B1"],
    start: "B2",
};

const split: CleanStep = {
    format: "clean",
    title: "Split out first names",
    task: "Put each person's first name in column `B`. Type the first one, then press [[flashFill]] and Flash Fill does the rest.",
    concept:
        "Flash Fill watches what you type next to your data. After one example it suggests the rest of the column, and [[flashFill]] accepts the suggestion.",
    keys: [["Flash Fill", "[[flashFill]]"]],
    sheet: SPLIT,
    source: "A",
    column: "B",
    expected: FIRST,
    problems: "first and last names share one cell",
    formula: '=TEXTBEFORE(A2," ")',
    checks: [{ kind: "value", cells: "B2:B6", expect: FIRST }],
    cells: ["B2", "B3", "B4", "B5", "B6"],
    pass: { lead: "Five first names from one example." },
    solution: [
        { do: "enter", cell: "B2", text: "Amara" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const JOIN: SheetSpec = {
    rows: 7,
    cols: 4,
    cells: {
        A1: "First",
        B1: "Last",
        C1: "Display name",
        D1: "Email",
        ...Object.fromEntries(FIRST.map((n, i) => [`A${R(i)}`, n])),
        ...Object.fromEntries(LAST.map((n, i) => [`B${R(i)}`, n])),
    },
    widths: { A: 90, B: 90, C: 140, D: 230 },
    locked: ["A1:B6", "C1:D1"],
    headers: ["A1:D1"],
    start: "C2",
};

const DISPLAY = ["Okafor, Amara", "Berg, Jonas", "Nair, Priya", "Silva, Tomás", "Li, Wen"];

const join: CleanStep = {
    format: "clean",
    title: "Join two columns",
    task: "The badge printer wants **Last, First**. Fill column `C` from the two name columns.",
    concept:
        "Flash Fill works the other way too. One example that reorders and joins two cells is enough for it to repeat the pattern.",
    keys: [["Flash Fill", "[[flashFill]]"]],
    sheet: JOIN,
    source: "A",
    column: "C",
    expected: DISPLAY,
    problems: "the first and last names are in separate columns, in the wrong order",
    formula: '=B2&", "&A2',
    checks: [{ kind: "value", cells: "C2:C6", expect: DISPLAY }],
    cells: ["C2", "C3", "C4", "C5", "C6"],
    pass: { lead: "Every badge name is ready." },
    solution: [
        { do: "enter", cell: "C2", text: "Okafor, Amara" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const EMAILS = [
    "amara.okafor@example.org",
    "jonas.berg@example.org",
    "priya.nair@example.org",
    "tomás.silva@example.org",
    "wen.li@example.org",
];

const email: CleanStep = {
    format: "clean",
    title: "Build email addresses",
    task: "Fill column `D` with addresses in the form **first.last@example.org**, all lower case.",
    concept:
        "An example can change capitals and add text as well as reorder. Flash Fill picks up the lower case, the dot and the domain from the one you type.",
    keys: [["Flash Fill", "[[flashFill]]"]],
    sheet: "keep",
    start: "D2",
    source: "A",
    column: "D",
    expected: EMAILS,
    problems: "the names have capitals and no domain",
    formula: '=LOWER(A2&"."&B2&"@example.org")',
    checks: [{ kind: "value", cells: "D2:D6", expect: EMAILS }],
    cells: ["D2", "D3", "D4", "D5", "D6"],
    pass: { lead: "Five addresses." },
    solution: [
        { do: "enter", cell: "D2", text: "amara.okafor@example.org" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const values: PredictStep = {
    format: "predict",
    title: "What Flash Fill leaves behind",
    task: "Amara has a new surname. Think about what happens to the display name you filled.",
    sheet: "keep",
    start: "B2",
    question: "You change `B2` from Okafor to Mensah. What does `C2` show?",
    options: ["Okafor, Amara", "Mensah, Amara", "#VALUE!", "Nothing"],
    answer: 0,
    explain:
        'Flash Fill types the results once. It doesn\'t keep reading column B, so `C2` stays as it was. When the source will change, a formula such as `=B2&", "&A2` keeps up with it.',
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "flash-fill",
    title: "Flash Fill",
    description: "Split and join text by showing one example.",
    level: "core",
    minutes: 5,
    icon: "zap",
    access: "free",
    format: "clean",
    steps: [split, join, email, values],
});
