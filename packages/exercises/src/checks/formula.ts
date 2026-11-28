// How formulas are written: the functions they call, which references they use and whether those
// carry $ signs, and no numbers typed in where a cell should be read. References are read from the
// engine's tokens, so "$G$1", "G$1" and "Sheet2!B2:B9" are told apart exactly.
import { parseRange } from "@cellwise/grid/model";
import type { Token } from "@cellwise/engine";
import { cellsOf, code, fail, formulaTokens, functionsIn, pass } from "./shared";
import type { CheckContext, CheckResult, FormulaCheck, RefRule, RefStyle } from "./types";

interface Area {
    readonly r1: number;
    readonly c1: number;
    readonly r2: number;
    readonly c2: number;
}

const DOLLARS: Record<Exclude<RefStyle, "any">, readonly [boolean, boolean]> = {
    // [column locked, row locked]
    absolute: [true, true],
    relative: [false, false],
    row: [false, true],
    column: [true, false],
};

const STYLE_WORDS: Record<RefStyle, string> = {
    absolute: "with both $ signs",
    relative: "without $ signs",
    row: "with the row locked",
    column: "with the column locked",
    any: "",
};

function ruleArea(rule: RefRule, dr: number, dc: number, shiftAll: boolean): Area | null {
    const r = parseRange(rule.ref.replace(/\$/g, ""));
    if (!r) return null;
    const [lockCol, lockRow] =
        rule.style === "any" || shiftAll ? [false, false] : DOLLARS[rule.style];
    const rows = lockRow ? 0 : dr;
    const cols = lockCol ? 0 : dc;
    return { r1: r.top + rows, c1: r.left + cols, r2: r.bottom + rows, c2: r.right + cols };
}

const sameArea = (a: Area, b: Area) =>
    a.r1 === b.r1 && a.c1 === b.c1 && a.r2 === b.r2 && a.c2 === b.c2;

function styleOf(t: Token): RefStyle {
    const abs = t.ref?.abs ?? [false, false, false, false];
    const col = abs[0] && (t.ref?.kind === "cell" || abs[2]);
    const row = abs[1] && (t.ref?.kind === "cell" || abs[3]);
    if (col && row) return "absolute";
    if (row) return "row";
    if (col) return "column";
    return "relative";
}

/** Numbers typed into a formula, with a following % read as a percentage. */
function numbersIn(tokens: readonly Token[]): number[] {
    const toks = tokens.filter((t) => t.type !== "space");
    return toks.flatMap((t, i) => {
        if (t.type !== "num") return [];
        const n = Number(t.text);
        return [toks[i + 1]?.text === "%" ? n / 100 : n];
    });
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function checkFormula(check: FormulaCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const ref = sheet.resolve(check.cells);
    const names = cellsOf(sheet, ref);
    const anchor = parseRange(ref.addrs[0] ?? "A1");
    for (const [i, addr] of ref.addrs.entries()) {
        const cell = names[i] ?? addr;
        const input = sheet.getInput(ref.sheet, addr);
        const vars = { cell: code(cell) };
        if (input === "")
            return fail(
                check,
                "empty",
                { lead: "{cell} is empty.", detail: "Start with = and build your formula." },
                vars,
                [cell],
            );
        if (!input.startsWith("="))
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
        const tokens = formulaTokens(input) ?? [];
        const fns = functionsIn(input);
        for (const fn of check.functions ?? []) {
            if (!fns.includes(fn.toUpperCase()))
                return fail(
                    check,
                    "function",
                    { lead: "{cell} doesn't use {fn}.", detail: "The task asks for {fn} here." },
                    { ...vars, fn: code(fn.toUpperCase()) },
                    [cell],
                );
        }
        if (check.anyOf?.length && !check.anyOf.some((fn) => fns.includes(fn.toUpperCase()))) {
            const list = check.anyOf.map((fn) => code(fn.toUpperCase())).join(" or ");
            return fail(
                check,
                "function",
                { lead: "{cell} needs a function.", detail: "Use {fn}." },
                { ...vars, fn: list },
                [cell],
            );
        }
        for (const fn of check.avoid ?? []) {
            if (fns.includes(fn.toUpperCase()))
                return fail(
                    check,
                    "avoid",
                    { lead: "{cell} uses {fn}.", detail: "This one can be done without it." },
                    { ...vars, fn: code(fn.toUpperCase()) },
                    [cell],
                );
        }
        const at = parseRange(addr);
        const dr = at && anchor ? at.top - anchor.top : 0;
        const dc = at && anchor ? at.left - anchor.left : 0;
        const refs = tokens.filter(
            (t) => t.type === "ref" && t.ref && (t.ref.sheet ?? ref.sheet) === ref.sheet,
        );
        for (const rule of check.refs ?? []) {
            const target = ruleArea(rule, dr, dc, false);
            if (!target) continue;
            const found = refs.find((t) => t.ref && sameArea(t.ref, target));
            const ok = found && (rule.style === "any" || styleOf(found) === rule.style);
            if (ok) continue;
            // A reference that should be locked usually slid when the formula was filled.
            const slid = ruleArea(rule, dr, dc, true);
            const moved = slid && refs.find((t) => t.ref && sameArea(t.ref, slid));
            const shown = found ?? moved;
            return fail(
                check,
                "reference",
                shown
                    ? {
                          lead: "{cell} reads {ref}.",
                          detail: "It should read {want} {style}, so it stays put when filled.",
                      }
                    : {
                          lead: "{cell} doesn't read {want}.",
                          detail: "Point at {want} in the formula.",
                      },
                {
                    ...vars,
                    ref: code(shown?.text ?? ""),
                    want: code(rule.ref.toUpperCase()),
                    style: STYLE_WORDS[rule.style],
                },
                [cell],
            );
        }
        if (check.noNumbers) {
            const typed = numbersIn(tokens);
            const banned =
                check.noNumbers === true
                    ? typed[0]
                    : typed.find((n) =>
                          (check.noNumbers as readonly number[]).some((b) => near(b, n)),
                      );
            if (banned !== undefined)
                return fail(
                    check,
                    "constant",
                    {
                        lead: "{cell} has {number} typed into the formula.",
                        detail: "If it changes, every formula needs editing. Point at the cell that holds it instead.",
                    },
                    { ...vars, number: code(String(banned)) },
                    [cell],
                );
        }
        for (const b of check.banned ?? []) {
            if (new RegExp(b.pattern, b.flags ?? "i").test(input))
                return fail(check, "banned", b.message, vars, [cell]);
        }
        if (check.calculates) {
            const real = tokens.filter((t) => t.type !== "space");
            if (real.length <= 1)
                return fail(
                    check,
                    "function",
                    {
                        lead: "{cell} only points at another cell.",
                        detail: "Write the calculation itself.",
                    },
                    vars,
                    [cell],
                );
        }
    }
    return pass(names);
}
