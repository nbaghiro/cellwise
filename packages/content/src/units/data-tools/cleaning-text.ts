import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { R } from "./orders";

/** A raw column and an empty clean column beside it, as the reference lesson lays them out. */
function rawSheet(header: readonly [string, string], raw: readonly string[]): SheetSpec {
    const last = raw.length + 1;
    return {
        rows: raw.length + 2,
        cols: 2,
        cells: {
            A1: header[0],
            B1: header[1],
            // The apostrophe keeps "$1,200" and the spaces as text, as an import would.
            ...Object.fromEntries(raw.map((text, i) => [`A${R(i + 2)}`, `'${text}`])),
        },
        widths: { A: 200, B: 190 },
        headers: ["A1:B1"],
        locked: [`A1:A${R(last)}`, "B1"],
        start: "B2",
    };
}

const cellsOf = (n: number) => Array.from({ length: n }, (_, i) => `B${R(i + 2)}`);

const NAMES = [
    "Ada Lovelace",
    "Grace Hopper",
    "Alan Turing",
    "Katherine Johnson",
    "Edsger Dijkstra",
];

const names: CleanStep = {
    format: "clean",
    title: "Fix the names",
    task: "Column `A` came from a web form. Put each name in `B` with normal capitals and no extra spaces.",
    sheet: rawSheet(
        ["Name (raw)", "Name"],
        [
            "  ada LOVELACE",
            "grace hopper ",
            "ALAN   turing",
            " katherine johnson",
            "Edsger DIJKSTRA  ",
        ],
    ),
    source: "A",
    column: "B",
    expected: NAMES,
    problems: "leading and trailing spaces, and random capitals",
    formula: "=PROPER(TRIM(A2))",
    checks: [{ kind: "value", cells: "B2:B6", expect: NAMES }],
    cells: cellsOf(5),
    pass: {
        lead: "Five clean names.",
        detail: "Flash Fill learned the pattern from your first one.",
    },
    solution: [
        { do: "enter", cell: "B2", text: NAMES[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const CITIES = ["Lisbon", "Osaka", "Toronto", "Nairobi", "Lima"];

const city: CleanStep = {
    format: "clean",
    title: "Pull out the city",
    task: "Column `A` holds `City, Country`. Put just the city in `B`.",
    sheet: rawSheet(
        ["Location", "City"],
        ["Lisbon, Portugal", "Osaka, Japan", "Toronto, Canada", "Nairobi, Kenya", "Lima, Peru"],
    ),
    source: "A",
    column: "B",
    expected: CITIES,
    problems: "two fields joined by a comma",
    formula: '=TEXTBEFORE(A2,",")',
    checks: [{ kind: "value", cells: "B2:B6", expect: CITIES }],
    cells: cellsOf(5),
    pass: {
        lead: "Cities split out.",
        detail: "TEXTBEFORE does the same thing as a formula, and updates when new rows arrive.",
    },
    solution: [
        { do: "enter", cell: "B2", text: CITIES[0] ?? "" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const AMOUNTS = [1200, 85, 430, 2050.5, 99];
const AMOUNT_SHEET = rawSheet(
    ["Amount (raw)", "Amount"],
    ["$1,200", "85 USD", "$  430", "2,050.50", "USD 99"],
);

const amounts: CleanStep = {
    format: "clean",
    title: "Turn the amounts into numbers",
    task: "The amounts in `A` are text with currency symbols and labels. Put the plain number in `B` so it can be summed.",
    sheet: {
        ...AMOUNT_SHEET,
        rows: 8,
        cells: { ...AMOUNT_SHEET.cells, A7: "Total" },
        formats: { B7: { number: "currency" }, A7: { bold: true } },
        locked: ["A1:A7", "B1"],
    },
    source: "A",
    column: "B",
    expected: AMOUNTS,
    problems: "dollar signs, commas and the word USD stop Excel reading them as numbers",
    checks: [{ kind: "value", cells: "B2:B6", expect: AMOUNTS }],
    cells: cellsOf(5),
    pass: {
        lead: "Real numbers now.",
        detail: "Select `B2:B6` and the status bar shows a sum of 3,864.50.",
    },
    solution: [
        { do: "enter", cell: "B2", text: String(AMOUNTS[0] ?? "") },
        { do: "keys", shortcut: "flashFill" },
    ],
};

const total: GuidedStep = {
    format: "guided",
    title: "Add them up",
    task: "In `B7`, total the clean amounts.",
    concept:
        "`SUM` skips text without a warning, so on column `A` it would return 0. On the clean column it adds every amount.",
    keys: [
        ["AutoSum", "[[autoSum]]"],
        ["Confirm", "Enter"],
    ],
    sheet: "keep",
    start: "B7",
    cells: ["B7"],
    hints: [
        "There's a shortcut that writes the SUM for you.",
        "Select `B7` and press [[autoSum]], then Enter.",
        "`=SUM(B2:B6)` in `B7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B7",
            expect: { formula: "=SUM(B2:B6)" },
            formula: true,
            changes: [{ set: { B3: 90 }, label: "the second amount changed to 90" }],
        },
    ],
    pass: { lead: "The amounts come to $3,864.50." },
    solution: [
        { do: "select", range: "B7" },
        { do: "keys", shortcut: "autoSum" },
        { do: "press", key: "Enter" },
    ],
};

export default defineExercise({
    slug: "cleaning-text",
    title: "Cleaning text",
    description: "Spaces, case and numbers stored as text.",
    level: "stretch",
    minutes: 7,
    icon: "eraser",
    access: "pro",
    format: "clean",
    steps: [names, city, amounts, total],
});
