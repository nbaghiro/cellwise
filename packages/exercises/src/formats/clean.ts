// Clean the data: a messy source column and an empty clean column beside it. Typing the first
// cleaned value brings Flash Fill suggestions for the rest; a formula filled down works as well.
// The clean column is compared on value and type, so a number stored as text fails even when it
// looks right.
import { defineFormat } from "../core/format";
import type { StepSession } from "../core/session";
import type { ExerciseSheet, SheetSpec } from "../core/sheet";
import type { Message } from "../core/text";
import { code } from "../core/text";
import type { StepBase } from "../core/types";
import { showValue, valueText } from "../core/values";
import type { CellValue } from "@cellwise/grid/model";

export interface CleanStep extends StepBase {
    /** The messy column, such as "A". */
    readonly source: string;
    /** The clean column, such as "B". Values start in row 2, under the header. */
    readonly column: string;
    /** What each clean cell should hold, from row 2 down. */
    readonly expected: readonly (string | number)[];
    /** What's wrong with the source, for the first hint. */
    readonly problems: string;
    /** A formula that cleans row 2, for the last hint. */
    readonly formula?: string;
}

/** The clean cell for the nth value, from 0: B2, B3 and so on. */
export const cleanCell = (step: CleanStep, i: number) => `${step.column}${String(i + 2)}`;

const same = (value: CellValue, want: string | number) =>
    typeof want === "number" ? value === want : valueText(value) === want;

/**
 * Flash Fill's suggestions by cell: once the first clean cell holds the right typed value, every
 * empty cell below it gets its expected value.
 */
export function flashFillSuggestions(step: CleanStep, sheet: ExerciseSheet): Map<string, string> {
    const out = new Map<string, string>();
    const name = sheet.firstSheet;
    const first = cleanCell(step, 0);
    const want = step.expected[0];
    const typed = sheet.getInput(name, first);
    if (want === undefined || typed.startsWith("=") || !same(sheet.getValue(name, first), want))
        return out;
    step.expected.forEach((value, i) => {
        const addr = cleanCell(step, i);
        if (i > 0 && sheet.getInput(name, addr) === "") out.set(addr, String(value));
    });
    return out;
}

/** Writes Flash Fill's suggestions into the sheet. Returns how many cells it filled. */
export function acceptFlashFill(step: CleanStep, sheet: ExerciseSheet): number {
    const suggestions = flashFillSuggestions(step, sheet);
    const name = sheet.firstSheet;
    sheet.batch(() => {
        for (const [addr, value] of suggestions) sheet.setInput(name, addr, value);
    });
    return suggestions.size;
}

export interface CleanOutcome {
    readonly ok: boolean;
    readonly message: Message;
    readonly cell: string | null;
}

/** Whether the clean column is right, or the first cell that isn't and why. */
export function cleanOutcome(step: CleanStep, sheet: ExerciseSheet): CleanOutcome {
    const name = sheet.firstSheet;
    const i = step.expected.findIndex(
        (want, k) => !same(sheet.getValue(name, cleanCell(step, k)), want),
    );
    if (i < 0)
        return {
            ok: true,
            message: step.pass ?? { lead: `Column ${step.column} is clean.` },
            cell: null,
        };
    const cell = cleanCell(step, i);
    const value = sheet.getValue(name, cell);
    const want = step.expected[i] ?? "";
    if (value === null || value === "")
        return {
            ok: false,
            cell,
            message: {
                lead: `${code(cell)} is empty.`,
                detail:
                    i === 0
                        ? "Type the cleaned version of the first row."
                        : "Accept the Flash Fill suggestion or fill a formula down.",
            },
        };
    const shown =
        typeof value === "string" ? `"${value}"` : showValue(value, sheet.getFormat(name, cell));
    const why =
        typeof want === "number" && typeof value === "string"
            ? "It's still text, so SUM will skip it."
            : typeof value === "string" && value !== value.trim()
              ? "There are extra spaces."
              : `It should read "${String(want)}".`;
    return { ok: false, cell, message: { lead: `${code(cell)} shows ${shown}.`, detail: why } };
}

/** The hint for a level: what's wrong with the source, then Flash Fill, then the formula. */
export function cleanHint(step: CleanStep, level: number): Message {
    const first = cleanCell(step, 0);
    if (level <= 1)
        return {
            lead: "Nudge.",
            detail: `Look at what's wrong in column ${step.source}: ${step.problems}.`,
        };
    if (level === 2)
        return {
            lead: "More specific.",
            detail: `Type \`${String(step.expected[0] ?? "")}\` into ${first}, then press [[flashFill]].`,
        };
    return {
        lead: "The answer.",
        detail: step.formula
            ? `Or write \`${step.formula}\` in ${first} and fill down with [[fillDown]].`
            : "Type each value as it should appear.",
    };
}

interface CleanSample {
    readonly title: string;
    readonly task: string;
    readonly header: readonly [string, string];
    readonly raw: readonly string[];
    readonly expected: readonly (string | number)[];
    readonly problems: string;
    readonly formula?: string;
    readonly pass: Message;
}

function cleanSheet(sample: CleanSample): SheetSpec {
    const cells: Record<string, string> = { A1: sample.header[0], B1: sample.header[1] };
    // The apostrophe keeps "$1,200" and the rest as text, as an import would.
    sample.raw.forEach((text, i) => (cells[`A${String(i + 2)}`] = `'${text}`));
    return {
        rows: sample.raw.length + 2,
        cols: 2,
        widths: { A: 200, B: 190 },
        cells,
        headers: ["A1", "B1"],
        locked: [`A1:A${String(sample.raw.length + 1)}`, "B1"],
        start: "B2",
    };
}

function cleanSample(sample: CleanSample): CleanStep {
    const last = sample.expected.length + 1;
    return {
        format: "clean",
        title: sample.title,
        task: sample.task,
        sheet: cleanSheet(sample),
        source: "A",
        column: "B",
        expected: sample.expected,
        problems: sample.problems,
        ...(sample.formula ? { formula: sample.formula } : {}),
        checks: [{ kind: "value", cells: `B2:B${String(last)}`, expect: sample.expected }],
        cells: sample.expected.map((_, i) => `B${String(i + 2)}`),
        pass: sample.pass,
        solution: [
            { do: "enter", cell: "B2", text: String(sample.expected[0] ?? "") },
            { do: "keys", shortcut: "flashFill" },
        ],
    };
}

const clean = defineFormat<CleanStep>({
    id: "clean",
    label: "Clean the data",
    icon: "eraser",
    kicker: "Clean the data",
    family: "apply",
    description:
        "Messy imported data with stray spaces, odd capitals, text that looks like numbers and joined fields. Turn it into something you can analyse.",
    live: false,
    idle: () => "Type the first clean value, or write a formula and fill it down.",
    validate: (step) =>
        step.expected.length ? [] : ["A clean step needs the values the clean column should hold."],
    replay: (step, action, session: StepSession) => {
        if (action.do !== "keys" || action.shortcut !== "flashFill") return false;
        const sheet = session.state.sheet;
        if (sheet) acceptFlashFill(step, sheet);
        return true;
    },
    sample: {
        format: "clean",
        steps: [
            cleanSample({
                title: "Fix the names",
                task: "Column A came from a web form. Put each name in `B` with normal capitals and no extra spaces.",
                header: ["Name (raw)", "Name"],
                raw: [
                    "  ada LOVELACE",
                    "grace hopper ",
                    "ALAN   turing",
                    " katherine johnson",
                    "Edsger DIJKSTRA  ",
                ],
                expected: [
                    "Ada Lovelace",
                    "Grace Hopper",
                    "Alan Turing",
                    "Katherine Johnson",
                    "Edsger Dijkstra",
                ],
                problems: "leading and trailing spaces, and random capitals",
                formula: "=PROPER(TRIM(A2))",
                pass: {
                    lead: "Five clean names.",
                    detail: "Flash Fill learned the pattern from your first one.",
                },
            }),
            cleanSample({
                title: "Split out the city",
                task: "Column A holds `City, Country`. Put just the city in `B`.",
                header: ["Location", "City"],
                raw: [
                    "Lisbon, Portugal",
                    "Osaka, Japan",
                    "Toronto, Canada",
                    "Nairobi, Kenya",
                    "Lima, Peru",
                ],
                expected: ["Lisbon", "Osaka", "Toronto", "Nairobi", "Lima"],
                problems: "two fields joined by a comma",
                formula: '=TEXTBEFORE(A2,",")',
                pass: {
                    lead: "Cities split out.",
                    detail: "TEXTBEFORE does the same thing as a formula, and updates when new rows arrive.",
                },
            }),
            cleanSample({
                title: "Make the amounts numbers",
                task: "The amounts in `A` are text with currency symbols and labels. Put the plain number in `B` so it can be summed.",
                header: ["Amount (raw)", "Amount"],
                raw: ["$1,200", "85 USD", "$  430", "2,050.50", "USD 99"],
                expected: [1200, 85, 430, 2050.5, 99],
                problems:
                    "dollar signs, commas and the word USD stop Excel reading them as numbers",
                pass: {
                    lead: "Real numbers now.",
                    detail: "Select B2:B6 and the status bar shows a sum of 3,864.50.",
                },
            }),
        ],
    },
});

export default clean;
