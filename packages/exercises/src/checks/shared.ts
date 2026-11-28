// Helpers every check uses: naming cells, building failures with overridable messages, and reading
// formulas into tokens.
import { ParseError, tokenize } from "@cellwise/engine";
import type { Token } from "@cellwise/engine";
import type { ExerciseSheet, ResolvedRef } from "../core/sheet";
import { code, fillMessage } from "../core/text";
import type { Message } from "../core/text";
import type { Check, CheckFailure, CheckResult, FailureReason } from "./types";

/** "B2" on the first sheet, "Prices!B2" elsewhere, so messages and marks name the right cell. */
export function cellName(sheet: ExerciseSheet, sheetName: string, addr: string): string {
    return sheetName === sheet.firstSheet ? addr : `${sheetName}!${addr}`;
}

export function cellsOf(sheet: ExerciseSheet, ref: ResolvedRef): string[] {
    return ref.addrs.map((a) => cellName(sheet, ref.sheet, a));
}

export function fail(
    check: Check,
    reason: FailureReason,
    fallback: Message,
    vars: Readonly<Record<string, string>>,
    cells: readonly string[] = [],
): CheckResult {
    const failure: CheckFailure = {
        kind: check.kind,
        reason,
        message: fillMessage(check.messages?.[reason] ?? fallback, vars),
        cells,
    };
    return { ok: false, ...failure };
}

export const pass = (cells: readonly string[] = []): CheckResult => ({ ok: true, cells });

/** Formula tokens without the "=", or null when the text doesn't parse. */
export function formulaTokens(formula: string): Token[] | null {
    try {
        return tokenize(formula.startsWith("=") ? formula.slice(1) : formula);
    } catch (e) {
        if (e instanceof ParseError) return null;
        throw e;
    }
}

/** Upper-case names of the functions a formula calls, in order. */
export function functionsIn(formula: string): string[] {
    const toks = (formulaTokens(formula) ?? []).filter((t) => t.type !== "space");
    return toks.flatMap((t, i) =>
        t.type === "name" && toks[i + 1]?.text === "("
            ? [t.text.toUpperCase().replace(/^_XLFN\./, "")]
            : [],
    );
}

export { code };
