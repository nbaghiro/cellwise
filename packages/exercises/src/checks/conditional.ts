// Conditional formatting: a rule of the right type, range and threshold exists, in any order of
// steps. highlighted() works out which cells a rule colours, so a format renderer can draw it and
// the highlight follows the values.
import { shiftFormula } from "@cellwise/engine";
import { parseA1, parseRange } from "@cellwise/grid/model";
import type { CellValue } from "@cellwise/grid/model";
import type { ConditionalRule } from "../core/features";
import type { ExerciseSheet } from "../core/sheet";
import { sameText, valueText } from "../core/values";
import { normalizeRef } from "./names";
import { code, fail, pass } from "./shared";
import type { CheckContext, CheckResult, ConditionalCheck } from "./types";

const normalValue = (v: number | string) => (typeof v === "number" ? String(v) : normalizeRef(v));

/** A threshold as a number: typed, or read from the cell a reference such as "=$H$1" names. */
function threshold(sheet: ExerciseSheet, rule: ConditionalRule, v: number | string | undefined) {
    if (v === undefined) return NaN;
    if (typeof v === "number") return v;
    if (v.startsWith("=")) {
        try {
            const target = v.slice(1).includes("!") ? v.slice(1) : `${rule.sheet}!${v.slice(1)}`;
            const value = sheet.value(target);
            return typeof value === "number" ? value : Number(value);
        } catch {
            return NaN;
        }
    }
    return Number(v);
}

function meets(op: NonNullable<ConditionalRule["operator"]>, v: number, a: number, b: number) {
    switch (op) {
        case "greater":
            return v > a;
        case "less":
            return v < a;
        case "greaterOrEqual":
            return v >= a;
        case "lessOrEqual":
            return v <= a;
        case "equal":
            return v === a;
        case "notEqual":
            return v !== a;
        case "between":
            return v >= Math.min(a, b) && v <= Math.max(a, b);
        case "notBetween":
            return v < Math.min(a, b) || v > Math.max(a, b);
        case "contains":
        case "begins":
        case "ends":
            return false;
    }
}

/** The A date occurring periods, as rule values name them, with the label the ribbon shows. */
export const DATE_PERIODS = {
    yesterday: "Yesterday",
    today: "Today",
    tomorrow: "Tomorrow",
    last7Days: "Last 7 days",
    lastWeek: "Last week",
    thisWeek: "This week",
    nextWeek: "Next week",
    lastMonth: "Last month",
    thisMonth: "This month",
    nextMonth: "Next month",
} as const;

export type DatePeriod = keyof typeof DATE_PERIODS;

/** A period from its id or the label the ribbon box shows, such as "Last 7 days". */
export function datePeriod(text: string): DatePeriod | null {
    const t = text.trim().toLowerCase();
    for (const [id, label] of Object.entries(DATE_PERIODS))
        if (id.toLowerCase() === t || label.toLowerCase() === t) return id as DatePeriod;
    return null;
}

/** Whether a date serial falls in a period around today, with weeks from Sunday as Excel has. */
function inPeriod(period: string, day: number, today: number): boolean {
    const weekStart = today - ((((today - 1) % 7) + 7) % 7);
    const month = (serial: number) => {
        const d = new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
        return d.getUTCFullYear() * 12 + d.getUTCMonth();
    };
    switch (period) {
        case "yesterday":
            return day === today - 1;
        case "today":
            return day === today;
        case "tomorrow":
            return day === today + 1;
        case "last7Days":
            return day > today - 7 && day <= today;
        case "lastWeek":
            return day >= weekStart - 7 && day < weekStart;
        case "thisWeek":
            return day >= weekStart && day < weekStart + 7;
        case "nextWeek":
            return day >= weekStart + 7 && day < weekStart + 14;
        case "lastMonth":
            return month(day) === month(today) - 1;
        case "thisMonth":
            return month(day) === month(today);
        case "nextMonth":
            return month(day) === month(today) + 1;
        default:
            return false;
    }
}

/** Whether a formula rule holds for a cell, its references moved from the range's top-left. */
function formulaHolds(sheet: ExerciseSheet, rule: ConditionalRule, origin: string, addr: string) {
    const from = parseA1(origin);
    const at = parseA1(addr);
    if (!rule.formula || !from || !at) return false;
    try {
        const shifted = shiftFormula(rule.formula, at.row - from.row, at.col - from.col);
        const v = sheet.engine.evaluateAt(rule.sheet, addr, shifted);
        return v === true || (typeof v === "number" && v !== 0);
    } catch {
        return false;
    }
}

/** The addresses in a rule's range that the rule colours. */
export function highlighted(sheet: ExerciseSheet, rule: ConditionalRule): string[] {
    const ref = sheet.resolve(`${rule.sheet}!${rule.range}`);
    const values: CellValue[] = ref.addrs.map((a) => sheet.getValue(ref.sheet, a));
    const nums = values.filter((v): v is number => typeof v === "number");
    const [a, b] = [
        threshold(sheet, rule, rule.values?.[0]),
        threshold(sheet, rule, rule.values?.[1]),
    ];
    const sorted = [...nums].sort((x, y) => x - y);
    const n = rule.count ?? 10;
    const k = rule.percent ? Math.max(1, Math.floor((nums.length * n) / 100)) : n;
    const average = nums.reduce((s, x) => s + x, 0) / (nums.length || 1);
    const counts = new Map<string, number>();
    for (const v of values) {
        const key = valueText(v).toLowerCase();
        if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const origin = ref.addrs[0] ?? "A1";
    let today = NaN;
    if (rule.type === "date") {
        const t = sheet.engine.evaluateAt(rule.sheet, origin, "=TODAY()");
        today = typeof t === "number" ? Math.floor(t) : NaN;
    }
    const hit = (v: CellValue, addr: string): boolean => {
        switch (rule.type) {
            case "cellIs":
                return typeof v === "number" && meets(rule.operator ?? "greater", v, a, b);
            case "text": {
                const text = valueText(v).toLowerCase();
                const needle = String(rule.values?.[0] ?? "").toLowerCase();
                if (rule.operator === "begins") return text.startsWith(needle);
                if (rule.operator === "ends") return text.endsWith(needle);
                return needle !== "" && text.includes(needle);
            }
            case "top":
                return (
                    typeof v === "number" &&
                    sorted.length > 0 &&
                    v >= (sorted[Math.max(0, sorted.length - k)] ?? Infinity)
                );
            case "bottom":
                return (
                    typeof v === "number" &&
                    sorted.length > 0 &&
                    v <= (sorted[Math.min(sorted.length, k) - 1] ?? -Infinity)
                );
            case "aboveAverage":
                return typeof v === "number" && v > average;
            case "belowAverage":
                return typeof v === "number" && v < average;
            case "duplicate":
                return (counts.get(valueText(v).toLowerCase()) ?? 0) > 1;
            case "unique":
                return counts.get(valueText(v).toLowerCase()) === 1;
            case "colorScale":
            case "dataBar":
            case "iconSet":
                return typeof v === "number";
            case "date":
                return (
                    typeof v === "number" &&
                    inPeriod(String(rule.values?.[0] ?? ""), Math.floor(v), today)
                );
            case "formula":
                return formulaHolds(sheet, rule, origin, addr);
        }
    };
    return ref.addrs.filter((addr, i) => hit(values[i] ?? null, addr));
}

/** How rules draw one cell: a fill, a colour-scale position, a data bar's length or an icon. */
export interface RuleLook {
    readonly fill?: boolean;
    /** 0 at the range's minimum to 1 at its maximum. */
    readonly scale?: number;
    /** The bar's share of the cell, from 0.1 at the minimum to 1 at the maximum. */
    readonly bar?: number;
    /** Icon set band: 0 for the bottom third of the range, 2 for the top. */
    readonly icon?: 0 | 1 | 2;
}

/** Every rule's look by cell on one sheet, for drawing. Later rules add to earlier ones. */
export function ruleLooks(sheet: ExerciseSheet, sheetName: string): Map<string, RuleLook> {
    const out = new Map<string, RuleLook>();
    const add = (addr: string, look: RuleLook) => out.set(addr, { ...out.get(addr), ...look });
    for (const rule of sheet.features().conditional) {
        if (rule.sheet !== sheetName) continue;
        let ref;
        try {
            ref = sheet.resolve(`${rule.sheet}!${rule.range}`);
        } catch {
            continue;
        }
        if (rule.type === "colorScale" || rule.type === "dataBar" || rule.type === "iconSet") {
            const nums = ref.addrs.map((a) => sheet.getValue(ref.sheet, a));
            const only = nums.filter((v): v is number => typeof v === "number");
            const lo = Math.min(...only);
            const span = Math.max(...only) - lo || 1;
            ref.addrs.forEach((addr, i) => {
                const v = nums[i];
                if (typeof v !== "number") return;
                const t = (v - lo) / span;
                if (rule.type === "colorScale") add(addr, { scale: t });
                else if (rule.type === "dataBar") add(addr, { bar: 0.1 + 0.9 * t });
                else add(addr, { icon: t >= 2 / 3 ? 2 : t >= 1 / 3 ? 1 : 0 });
            });
            continue;
        }
        for (const addr of highlighted(sheet, rule)) add(addr, { fill: true });
    }
    return out;
}

function sameRange(sheet: ExerciseSheet, rule: ConditionalRule, cells: string): boolean {
    const want = sheet.resolve(cells);
    const have = parseRange(rule.range.replace(/\$/g, ""));
    const range = parseRange(want.range);
    return (
        rule.sheet === want.sheet &&
        !!have &&
        !!range &&
        have.top === range.top &&
        have.left === range.left &&
        have.bottom === range.bottom &&
        have.right === range.right
    );
}

export function checkConditional(check: ConditionalCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const rules = sheet.features().conditional;
    const onRange = rules.filter((r) => sameRange(sheet, r, check.cells));
    const vars = { range: code(sheet.resolve(check.cells).range) };
    if (!onRange.length)
        return fail(
            check,
            "missing",
            {
                lead: "{range} has no conditional formatting rule yet.",
                detail: "Select {range} and add the rule.",
            },
            vars,
        );
    const match = onRange.find(
        (r) =>
            r.type === check.type &&
            (!check.operator || r.operator === check.operator) &&
            (check.count === undefined || r.count === check.count) &&
            (!check.values ||
                (r.values?.length === check.values.length &&
                    check.values.every((v, i) => {
                        const have = r.values?.[i];
                        return have !== undefined && sameText(normalValue(have), normalValue(v));
                    }))) &&
            (!check.formula || normalizeRef(r.formula ?? "") === normalizeRef(check.formula)),
    );
    if (match) return pass();
    return fail(
        check,
        "mismatch",
        {
            lead: "The rule on {range} isn't the one asked for.",
            detail: "Open Manage Rules and compare its type and threshold with the task.",
        },
        vars,
    );
}
