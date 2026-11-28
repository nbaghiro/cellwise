// Data validation: a rule of the right kind covers every cell asked for. A list typed into the rule
// and a list read from cells both count, compared on their items. ruleFor and allows let the grid
// enforce the same rules when someone types.
import { parseRange } from "@cellwise/grid/model";
import type { CellValue } from "@cellwise/grid/model";
import type { ValidationRule } from "../core/features";
import type { ExerciseSheet } from "../core/sheet";
import { sameText, valueText } from "../core/values";
import { cellsOf, code, fail, pass } from "./shared";
import type { CheckContext, CheckResult, ValidationCheck } from "./types";

function covers(rule: ValidationRule, sheet: string, addr: string): boolean {
    if (rule.sheet !== sheet) return false;
    const area = parseRange(rule.range.replace(/\$/g, ""));
    const at = parseRange(addr);
    return (
        !!area &&
        !!at &&
        at.top >= area.top &&
        at.top <= area.bottom &&
        at.left >= area.left &&
        at.left <= area.right
    );
}

/** The rule on a cell; the last one added wins, as when Excel replaces a rule. */
export function ruleFor(
    sheet: ExerciseSheet,
    sheetName: string,
    addr: string,
): ValidationRule | null {
    const rules = sheet.features().validation.filter((r) => covers(r, sheetName, addr));
    return rules.at(-1) ?? null;
}

/** The items of a list rule, reading its source cells when it has one. */
export function listItems(sheet: ExerciseSheet, rule: ValidationRule): string[] {
    if (rule.values) return [...rule.values];
    if (!rule.source) return [];
    const text = rule.source.startsWith("=") ? rule.source.slice(1) : rule.source;
    try {
        const ref = sheet.resolve(text);
        return ref.addrs
            .map((a) => valueText(sheet.getValue(ref.sheet, a)))
            .filter((v) => v !== "");
    } catch {
        return text.split(",").map((v) => v.trim());
    }
}

function compare(op: ValidationRule["operator"], n: number, min: number, max: number): boolean {
    switch (op ?? "between") {
        case "between":
            return n >= min && n <= max;
        case "notBetween":
            return n < min || n > max;
        case "equal":
            return n === min;
        case "notEqual":
            return n !== min;
        case "greater":
            return n > min;
        case "less":
            return n < min;
        case "greaterOrEqual":
            return n >= min;
        case "lessOrEqual":
            return n <= min;
    }
}

/** Whether a rule accepts a value. Custom rules aren't evaluated here and always accept. */
export function allows(sheet: ExerciseSheet, rule: ValidationRule, value: CellValue): boolean {
    if (value === null || value === "") return rule.allowBlank ?? true;
    const num = (v: number | string | undefined) => (v === undefined ? NaN : Number(v));
    switch (rule.type) {
        case "list":
            return listItems(sheet, rule).some((item) => sameText(item, valueText(value)));
        case "whole":
        case "decimal":
        case "date":
        case "time": {
            if (typeof value !== "number") return false;
            if (rule.type === "whole" && !Number.isInteger(value)) return false;
            return compare(rule.operator, value, num(rule.min), num(rule.max));
        }
        case "textLength":
            return compare(rule.operator, valueText(value).length, num(rule.min), num(rule.max));
        case "custom":
            return true;
    }
}

const sameItems = (a: readonly string[], b: readonly string[]) =>
    a.length === b.length && a.every((x) => b.some((y) => sameText(x, y)));

export function checkValidation(check: ValidationCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const ref = sheet.resolve(check.cells);
    const names = cellsOf(sheet, ref);
    const range = code(ref.range);
    for (const [i, addr] of ref.addrs.entries()) {
        const cell = names[i] ?? addr;
        const rule = ruleFor(sheet, ref.sheet, addr);
        const vars = { cell: code(cell), range };
        if (!rule)
            return fail(
                check,
                "missing",
                {
                    lead: "{cell} has no validation rule.",
                    detail: "Select {range} and add the rule.",
                },
                vars,
                [cell],
            );
        const mismatch =
            rule.type !== check.type ||
            (check.values !== undefined && !sameItems(listItems(sheet, rule), check.values)) ||
            (check.operator !== undefined && (rule.operator ?? "between") !== check.operator) ||
            (check.min !== undefined && String(rule.min) !== String(check.min)) ||
            (check.max !== undefined && String(rule.max) !== String(check.max)) ||
            (check.style && (rule.error?.style ?? "stop") !== check.style);
        if (mismatch)
            return fail(
                check,
                "mismatch",
                {
                    lead: "The rule on {cell} isn't the one asked for.",
                    detail: "Open Data Validation and compare it with the task.",
                },
                vars,
                [cell],
            );
    }
    return pass(names);
}
