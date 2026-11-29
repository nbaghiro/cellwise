// Cells hold the right values, as formulas when asked, and keep doing so when inputs change. A
// formula in the expectation is computed in a copy of the sheet at each target cell, so filling
// "=B2*C2" down D2:D6 expects row 3 to equal B3*C3 whatever the data says.
import { shiftFormula } from "@cellwise/engine";
import { isError, parseRange } from "@cellwise/grid/model";
import type { CellValue } from "@cellwise/grid/model";
import type { ExerciseSheet, ResolvedRef } from "../core/sheet";
import { sameValue, showValue, toCellValue } from "../core/values";
import { cellsOf, code, fail, formulaTokens, pass } from "./shared";
import type { CheckContext, CheckResult, Expected, InputChange, ValueCheck } from "./types";

/** A formula that reads no cell, name or function, such as "=18.2", is a typed value. */
function readsNothing(input: string): boolean {
    const tokens = formulaTokens(input);
    return tokens !== null && !tokens.some((t) => ["ref", "name", "struct"].includes(t.type));
}

const isFormula = (e: Expected): e is { readonly formula: string } =>
    typeof e === "object" && e !== null;

function expectations(check: ValueCheck, count: number): Expected[] {
    const list = Array.isArray(check.expect) ? (check.expect as readonly Expected[]) : null;
    if (list) return Array.from({ length: count }, (_, i) => list[i] ?? null);
    const one = check.expect as Expected;
    return Array.from({ length: count }, () => one);
}

/** The expected value of each target cell, computed in a copy of the sheet. */
export function expectedValues(
    sheet: ExerciseSheet,
    ref: ResolvedRef,
    expect: readonly Expected[],
): CellValue[] {
    const anchor = parseRange(ref.addrs[0] ?? "A1");
    const formulas = expect.some(isFormula);
    const scratch = formulas ? sheet.clone() : null;
    if (scratch && anchor) {
        scratch.batch(() => {
            ref.addrs.forEach((addr, i) => {
                const e = expect[i] ?? null;
                const at = parseRange(addr);
                if (!isFormula(e) || !at) return;
                const text = e.formula.startsWith("=") ? e.formula : `=${e.formula}`;
                const shifted = shiftFormula(text, at.top - anchor.top, at.left - anchor.left);
                scratch.setInput(ref.sheet, addr, shifted);
            });
        });
    }
    return ref.addrs.map((addr, i) => {
        const e = expect[i] ?? null;
        if (isFormula(e)) return scratch ? scratch.getValue(ref.sheet, addr) : null;
        return toCellValue(e);
    });
}

function applyChange(sheet: ExerciseSheet, change: InputChange): ExerciseSheet {
    const copy = sheet.clone();
    copy.batch(() => {
        for (const [target, value] of Object.entries(change.set)) {
            const { sheet: on, addrs } = copy.resolve(target);
            const input =
                value === null
                    ? ""
                    : typeof value === "boolean"
                      ? String(value).toUpperCase()
                      : String(value);
            for (const addr of addrs) copy.setInput(on, addr, input);
        }
    });
    return copy;
}

export function checkValue(check: ValueCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const ref = sheet.resolve(check.cells);
    const names = cellsOf(sheet, ref);
    const expect = expectations(check, ref.addrs.length);
    const wanted = expectedValues(sheet, ref, expect);
    const first = names[0] ?? check.cells;
    const options = {
        ...(check.tolerance === undefined ? {} : { tolerance: check.tolerance }),
        ...(check.ignoreCase === undefined ? {} : { ignoreCase: check.ignoreCase }),
    };

    for (const [i, addr] of ref.addrs.entries()) {
        const cell = names[i] ?? addr;
        const input = sheet.getInput(ref.sheet, addr);
        const value = sheet.getValue(ref.sheet, addr);
        const want = wanted[i] ?? null;
        const format = sheet.getFormat(ref.sheet, addr);
        const vars = {
            cell: code(cell),
            first: code(first),
            value: showValue(value, format),
            expected: showValue(want, format),
        };
        // A cell a spilling formula fills has no input of its own but holds that formula's value.
        const spilled = input === "" && sheet.spillSource(ref.sheet, addr) !== null;
        if (input === "" && !spilled && want !== null) {
            const detail =
                i === 0
                    ? "Start with = and build your formula."
                    : "Fill your formula from {first} to {cell}.";
            return fail(check, "empty", { lead: "{cell} is empty.", detail }, vars, [cell]);
        }
        const typed = !input.startsWith("=") || readsNothing(input);
        if (check.formula && typed && !spilled) {
            return fail(
                check,
                "typed",
                {
                    lead: "{cell} holds a typed value.",
                    detail: "Write a formula so it updates when the data changes.",
                },
                vars,
                [cell],
            );
        }
        if (check.constant && !typed) {
            return fail(
                check,
                "live",
                {
                    lead: "{cell} still holds a formula.",
                    detail: "Paste it as a value, so it stays put when its source changes.",
                },
                vars,
                [cell],
            );
        }
        if (sameValue(value, want, options)) continue;
        if (isError(value)) {
            return fail(
                check,
                "error",
                { lead: "{cell} shows {value}.", detail: "Check which cells the formula reads." },
                vars,
                [cell],
            );
        }
        return fail(
            check,
            "wrong",
            { lead: "{cell} shows {value}.", detail: "It should be {expected}." },
            vars,
            [cell],
        );
    }

    for (const change of check.changes ?? []) {
        const changed = applyChange(sheet, change);
        const after = expectedValues(changed, ref, expect);
        for (const [i, addr] of ref.addrs.entries()) {
            const value = changed.getValue(ref.sheet, addr);
            const want = after[i] ?? null;
            if (sameValue(value, want, options)) continue;
            const cell = names[i] ?? addr;
            const format = sheet.getFormat(ref.sheet, addr);
            return fail(
                check,
                "stale",
                {
                    lead: "Right answer, but it doesn't follow the data.",
                    detail: "When {label}, {cell} showed {value} instead of {expected}. {tip}",
                },
                {
                    cell: code(cell),
                    first: code(first),
                    label: change.label,
                    tip:
                        change.tip ??
                        "Use ranges and references rather than fixed cells or numbers.",
                    value: showValue(value, format),
                    expected: showValue(want, format),
                },
                [cell],
            );
        }
    }
    return pass(names);
}
