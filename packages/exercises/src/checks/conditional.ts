// Conditional formatting: a rule of the right type, range and threshold exists, in any order of
// steps. highlighted() works out which cells a rule colours, so a format renderer can draw it and
// the highlight follows the values.
import { parseRange } from "@cellwise/grid/model";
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

/** The addresses in a rule's range that the rule colours. Formula rules aren't evaluated here. */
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
    const hit = (v: CellValue): boolean => {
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
            case "formula":
                return false;
        }
    };
    return ref.addrs.filter((_, i) => hit(values[i] ?? null));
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
