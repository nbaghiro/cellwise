// Format to match: a finished target sits beside the learner's sheet. Every cell in the compared
// range is matched on number format, bold, bottom border, fill and highlight, however each was
// applied, so the ribbon, a shortcut or a rule all count.
import { highlighted } from "../checks/conditional";
import type { ConditionalRule } from "../core/features";
import { defineFormat } from "../core/format";
import { replayRibbon } from "./exam-task";
import { createSheet } from "../core/sheet";
import type { ExerciseSheet, SheetSpec } from "../core/sheet";
import type { Message, RichText } from "../core/text";
import { code } from "../core/text";
import type { StepBase } from "../core/types";
import type { NumberFormat } from "@cellwise/grid/model";

/** What a cell can carry beyond its value. Border and fill live beside the workbook for now. */
export interface CellStyle {
    readonly number?: NumberFormat;
    /** A custom number format code, such as "0.0%". */
    readonly code?: string;
    readonly bold?: boolean;
    readonly border?: boolean;
    readonly fill?: boolean;
}

/** Bottom border and fill by cell, which the workbook doesn't hold yet. */
export type Decorations = Readonly<
    Record<string, { readonly border?: boolean; readonly fill?: boolean }>
>;

export interface FormatStep extends StepBase {
    /** The range compared cell by cell, such as "A1:E5". */
    readonly compare: string;
    /** How every cell in the target looks. */
    readonly target: Readonly<Record<string, CellStyle>>;
    /** Highlight rules on the target. */
    readonly targetRules?: readonly ConditionalRule[];
    /** Borders and fills the learner's sheet starts with. */
    readonly decorations?: Decorations;
    /** The ribbon's starting threshold for a highlight rule. */
    readonly threshold?: number;
    /** The detail under a pass. */
    readonly done?: Message;
}

export type StyleProp = "number" | "bold" | "border" | "fill" | "highlight";

const PROPS: readonly StyleProp[] = ["number", "bold", "border", "fill", "highlight"];

const NUMBER_NAMES: Readonly<Record<string, string>> = {
    currency: "Currency",
    percent: "Percentage",
    number: "Number",
    integer: "Number with no decimals",
    date: "Date",
    time: "Time",
    duration: "Duration",
    general: "General",
};

const PROP_NAMES: Readonly<Record<StyleProp, string>> = {
    number: "format",
    bold: "bold",
    border: "bottom border",
    fill: "fill",
    highlight: "highlight",
};

export interface CellLook {
    readonly number: string;
    readonly bold: boolean;
    readonly border: boolean;
    readonly fill: boolean;
    readonly highlight: boolean;
}

export interface StyleDiff {
    readonly cell: string;
    readonly prop: StyleProp;
    readonly yours: string | boolean;
    readonly target: string | boolean;
}

/** The cells a set of conditional rules colours on a sheet. */
export function highlightedCells(sheet: ExerciseSheet, rules: readonly ConditionalRule[]) {
    return new Set(rules.flatMap((rule) => highlighted(sheet, rule)));
}

function lookOf(
    sheet: ExerciseSheet,
    addr: string,
    decorations: Decorations,
    hits: ReadonlySet<string>,
): CellLook {
    const f = sheet.getFormat(sheet.firstSheet, addr);
    return {
        number: f.code ?? NUMBER_NAMES[f.number ?? "general"] ?? "General",
        bold: f.bold ?? false,
        border: decorations[addr]?.border ?? false,
        fill: decorations[addr]?.fill ?? false,
        highlight: hits.has(addr),
    };
}

/** The target as a workbook: the learner's values with the target's formats and rules. */
export function targetSheet(step: FormatStep, spec: SheetSpec): ExerciseSheet {
    const formats = Object.fromEntries(
        Object.entries(step.target).map(([addr, s]) => [
            addr,
            {
                ...(s.number ? { number: s.number } : {}),
                ...(s.code ? { code: s.code } : {}),
                ...(s.bold ? { bold: true } : {}),
            },
        ]),
    );
    const { formats: _start, features: _features, ...rest } = spec;
    return createSheet({
        ...rest,
        formats,
        features: { conditional: step.targetRules ?? [] },
    });
}

/** The borders and fills in a set of cell styles. */
export function decorationsOf(styles: Readonly<Record<string, CellStyle>>): Decorations {
    return Object.fromEntries(
        Object.entries(styles).map(([addr, s]) => [
            addr,
            { ...(s.border ? { border: true } : {}), ...(s.fill ? { fill: true } : {}) },
        ]),
    );
}

/** Every difference between the learner's sheet and the target, cell by cell in reading order. */
export function formatDiffs(
    step: FormatStep,
    yours: ExerciseSheet,
    decorations: Decorations,
    target: ExerciseSheet,
): StyleDiff[] {
    const mine = highlightedCells(yours, yours.features().conditional);
    const theirs = highlightedCells(target, target.features().conditional);
    const want = decorationsOf(step.target);
    const out: StyleDiff[] = [];
    for (const addr of yours.resolve(step.compare).addrs) {
        const y = lookOf(yours, addr, decorations, mine);
        const t = lookOf(target, addr, want, theirs);
        for (const prop of PROPS)
            if (y[prop] !== t[prop])
                out.push({ cell: addr, prop, yours: y[prop], target: t[prop] });
    }
    return out;
}

/** "A1 needs bold", "C2 is General, target is Currency". */
export function describeDiff(d: StyleDiff): RichText {
    if (d.prop === "number")
        return `**${d.cell}** is ${String(d.yours)}, target is ${String(d.target)}`;
    return `**${d.cell}** ${d.target ? "needs" : "shouldn't have"} ${PROP_NAMES[d.prop]}`;
}

/** The cells that differ, each once. */
export const differingCells = (diffs: readonly StyleDiff[]) => [
    ...new Set(diffs.map((d) => d.cell)),
];

/** What Check says while differences are left. */
export function diffMessage(diffs: readonly StyleDiff[]): Message {
    const first = diffs[0];
    if (!first) return { lead: "Your sheet matches the target." };
    const cells = differingCells(diffs).length;
    return {
        lead: `${describeDiff(first).replace(/\*\*/g, "")}.`,
        detail:
            diffs.length > 1
                ? `${String(cells)} cells differ. They're marked in red.`
                : "That's the last difference.",
    };
}

/** A rule's name as the Format tab's buttons say it. */
function ruleName(rule: ConditionalRule | undefined): string {
    switch (rule?.type) {
        case "cellIs":
            return rule.operator === "less"
                ? "Less than"
                : rule.operator === "equal"
                  ? "Equal to"
                  : "Greater than";
        case "text":
            return "Text contains";
        case "top":
            return "Top items";
        case "bottom":
            return "Bottom items";
        case "aboveAverage":
            return "Above average";
        case "belowAverage":
            return "Below average";
        case "duplicate":
        case "unique":
            return "Duplicate values";
        case "date":
            return "A date occurring";
        case "dataBar":
            return "Data bars";
        case "colorScale":
            return "Colour scale";
        case "iconSet":
            return "Icon set";
        case "formula":
        case undefined:
            return "Greater than";
    }
}

/** The hint for a level: where to start, then how to fix the first difference. */
export function formatHint(step: FormatStep, diffs: readonly StyleDiff[], level: number): Message {
    const d = diffs[0];
    if (!d) return { lead: "Every cell matches.", detail: "Press Check." };
    if (level <= 1)
        return {
            lead: "Nudge.",
            detail: `Compare the two sheets cell by cell. Start with ${code(d.cell)}.`,
        };
    const column = step.compare.split(":")[0]?.replace(/\d+/, "") ?? "";
    const how: Record<StyleProp, RichText> = {
        number:
            d.target === "Currency"
                ? "Select it and use Currency on the Home tab or [[currency]]."
                : d.target === "Percentage"
                  ? "Select it and use Percent on the Home tab or [[percent]]."
                  : `Select it and use ${String(d.target)} on the Home tab.`,
        bold: "Press [[bold]].",
        border: "Use Bottom border on the Home tab.",
        fill: "Use Fill colour on the Home tab.",
        highlight:
            step.targetRules?.[0]?.type === "formula"
                ? "Select the range, then use New rule on the Format tab and enter the formula."
                : `Select the ${column} values and add a ${ruleName(step.targetRules?.[0])} rule on the Format tab.`,
    };
    return { lead: `${code(d.cell)}:`, detail: how[d.prop] };
}

const R = (row: number) => String(row);

const REPORT_CELLS = {
    A1: "Product",
    B1: "Units",
    C1: "Price",
    D1: "Revenue",
    E1: "Share",
    A2: "Laptops",
    B2: 42,
    C2: 1100,
    D2: 46200,
    E2: 0.62,
    A3: "Monitors",
    B3: 75,
    C3: 240,
    D3: 18000,
    E3: 0.24,
    A4: "Docks",
    B4: 64,
    C4: 160,
    D4: 10240,
    E4: 0.14,
    A5: "Total",
    B5: 181,
    D5: 74440,
    E5: 1,
} as const;

const REPORT_TARGET: Record<string, CellStyle> = {
    ...Object.fromEntries(
        ["A1", "B1", "C1", "D1", "E1"].map((a) => [a, { bold: true, border: true }]),
    ),
    ...Object.fromEntries(
        [2, 3, 4, 5].flatMap((r): [string, CellStyle][] => [
            [`C${R(r)}`, { number: "currency" }],
            [`D${R(r)}`, { number: "currency" }],
            [`E${R(r)}`, { number: "percent" }],
        ]),
    ),
    A5: { bold: true },
    B5: { bold: true },
    D5: { bold: true, number: "currency" },
    E5: { bold: true, number: "percent" },
};

const reportSheet = (formats: SheetSpec["formats"] = {}): SheetSpec => ({
    rows: 6,
    cols: 5,
    widths: { A: 96, C: 104, D: 112 },
    cells: REPORT_CELLS,
    formats,
    start: "B2",
});

const targetFormats = Object.fromEntries(
    Object.entries(REPORT_TARGET).map(([addr, s]) => [
        addr,
        { ...(s.number ? { number: s.number } : {}), ...(s.bold ? { bold: true } : {}) },
    ]),
);

const SAMPLE_STEPS: readonly FormatStep[] = [
    {
        format: "format",
        title: "Match the report",
        task: "Format `A1:E5` so it matches the target: bold headers with a bottom border, prices and revenue as currency, share as a percentage, and a bold total row.",
        sheet: reportSheet(),
        compare: "A1:E5",
        target: REPORT_TARGET,
        keys: [
            ["Currency", "[[currency]]"],
            ["Percent", "[[percent]]"],
            ["Bold", "[[bold]]"],
        ],
        done: {
            lead: "Matches the target.",
            detail: "Same numbers as before, now readable at a glance.",
        },
    },
    {
        format: "format",
        title: "Highlight large orders",
        task: "Highlight every revenue value over **$15,000** in `D2:D4` with a rule, so it updates when the numbers change.",
        concept:
            "A conditional format is a rule, not a colour. Change D3 to $12,000 and the highlight would move on its own.",
        sheet: reportSheet(targetFormats),
        decorations: decorationsOf(REPORT_TARGET),
        compare: "D2:D4",
        target: REPORT_TARGET,
        targetRules: [
            {
                sheet: "Sheet1",
                range: "D2:D4",
                type: "cellIs",
                operator: "greater",
                values: [15000],
            },
        ],
        threshold: 15000,
        done: {
            lead: "D2 and D3 are highlighted by a rule.",
            detail: "D4 stays plain because $10,240 is under the threshold.",
        },
    },
];

const format = defineFormat<FormatStep>({
    id: "format",
    label: "Format to match",
    icon: "paintbrush",
    kicker: "Format to match",
    family: "apply",
    description:
        "A finished target sits next to your sheet. Make yours match using formats, borders and highlight rules.",
    desktopOnly: true,
    live: false,
    idle: () => "Make your sheet match the target. Any method counts.",
    validate: (step) => (step.compare ? [] : ["A format step needs a range to compare."]),
    // The ribbon over the sheet: rule buttons, the rule box and the New rule dialog.
    replay: replayRibbon,
    sample: { format: "format", steps: SAMPLE_STEPS },
});

export default format;
