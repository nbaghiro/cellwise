// Editing helpers that work on a formula's text: tidying, filling, F4 and sheet renames.

import { colIndex, colName, MAX_COLS, MAX_ROWS, quoteSheet } from "./address";
import { ParseError, type RefSpec, type Token, tokenize } from "./parser";

function safeTokens(body: string): Token[] | null {
    try {
        return tokenize(body);
    } catch (e) {
        if (e instanceof ParseError) return null;
        throw e;
    }
}

function splitPrefix(text: string): [string, string] {
    const bang = text.lastIndexOf("!");
    return bang < 0 ? ["", text] : [text.slice(0, bang + 1), text.slice(bang + 1)];
}

/** Upper-cases functions and references and closes open brackets, as Excel does on Enter. */
export function normalizeFormula(text: string): string {
    if (!text.startsWith("=")) return text;
    const body = text.slice(1);
    const toks = safeTokens(body);
    if (!toks) return text;
    let out = "";
    let at = 0;
    let depth = 0;
    toks.forEach((t, i) => {
        out += body.slice(at, t.start);
        let piece = t.text;
        if (t.type === "ref") {
            const [prefix, rest] = splitPrefix(piece);
            piece = prefix + rest.toUpperCase();
        } else if (t.type === "name" && toks[i + 1]?.text === "(") piece = piece.toUpperCase();
        else if (t.type === "bool" || t.type === "err") piece = piece.toUpperCase();
        else if (t.type === "paren") depth += t.text === "(" ? 1 : -1;
        out += piece;
        at = t.end;
    });
    out += body.slice(at);
    return "=" + out + ")".repeat(Math.max(0, depth));
}

const PART = /^(\$?)([A-Za-z]{1,3})?(\$?)(\d{1,7})?$/;

function shiftPart(part: string, dr: number, dc: number): string | null {
    const m = PART.exec(part);
    if (!m) return part;
    const [, ac = "", letters, ar = "", digits] = m;
    let out = "";
    if (letters !== undefined) {
        const c = ac ? colIndex(letters) : colIndex(letters) + dc;
        if (c < 0 || c >= MAX_COLS) return null;
        out += ac + colName(c);
    }
    if (digits !== undefined) {
        const r = ar ? Number(digits) - 1 : Number(digits) - 1 + dr;
        if (r < 0 || r >= MAX_ROWS) return null;
        out += ar + String(r + 1);
    }
    return out;
}

/**
 * Moves relative references by rows and columns, keeping `$` parts, for fill and copy. A
 * reference pushed off the sheet becomes #REF!.
 */
export function shiftFormula(text: string, dr: number, dc: number): string {
    if (!text.startsWith("=")) return text;
    const body = text.slice(1);
    const toks = safeTokens(body);
    if (!toks) return text;
    let out = "";
    let at = 0;
    for (const t of toks) {
        out += body.slice(at, t.start);
        at = t.end;
        if (t.type !== "ref") {
            out += t.text;
            continue;
        }
        const [prefix, rest0] = splitPrefix(t.text);
        const spill = rest0.endsWith("#");
        const rest = spill ? rest0.slice(0, -1) : rest0;
        // Trim references keep their dots: `A1:.A9` splits into "A1", ":.", "A9".
        const pieces = rest.split(/(\.?:\.?)/);
        const parts = pieces.map((p, i) => (i % 2 ? p : shiftPart(p, dr, dc)));
        out += parts.some((p) => p === null)
            ? "#REF!"
            : prefix + parts.join("") + (spill ? "#" : "");
    }
    return "=" + out + body.slice(at);
}

/** F4: cycles the reference at the caret through $A$1, A$1, $A1 and A1. */
export function cycleRef(text: string, caret: number): { text: string; caret: number } {
    const offset = text.startsWith("=") ? 1 : 0;
    const body = text.slice(offset);
    const refs = (safeTokens(body) ?? []).filter((t) => t.type === "ref");
    if (!refs.length) return { text, caret };
    const pos = caret - offset;
    const tk = refs.find((t) => pos >= t.start && pos <= t.end) ?? refs[refs.length - 1];
    if (!tk) return { text, caret };
    const [prefix, rest] = splitPrefix(tk.text);
    const first = PART.exec(rest.split(":")[0] ?? "");
    const state = (first?.[1] ? 2 : 0) + (first?.[3] ? 1 : 0);
    const next: [boolean, boolean] =
        state === 0
            ? [true, true]
            : state === 3
              ? [false, true]
              : state === 1
                ? [true, false]
                : [false, false];
    const fix = (p: string) => {
        const m = PART.exec(p);
        if (!m) return p;
        return (
            (m[2] ? (next[0] ? "$" : "") + m[2] : "") + (m[4] ? (next[1] ? "$" : "") + m[4] : "")
        );
    };
    const rep = prefix + rest.split(":").map(fix).join(":");
    const nb = body.slice(0, tk.start) + rep + body.slice(tk.end);
    return { text: text.slice(0, offset) + nb, caret: offset + tk.start + rep.length };
}

/** Rewrites references to a renamed sheet. */
export function renameSheetInFormula(text: string, from: string, to: string): string {
    if (!text.startsWith("=")) return text;
    const body = text.slice(1);
    const toks = safeTokens(body);
    if (!toks) return text;
    const key = from.toLowerCase();
    let out = "";
    let at = 0;
    for (const t of toks) {
        out += body.slice(at, t.start);
        at = t.end;
        if (t.type === "name" && t.sheet !== undefined) {
            const sheet = t.sheet.toLowerCase() === key ? to : t.sheet;
            out += `${quoteSheet(sheet)}!${splitPrefix(t.text)[1]}`;
            continue;
        }
        const spec = t.ref;
        const first = spec?.sheet ?? null;
        if (t.type !== "ref" || !spec || first === null) {
            out += t.text;
            continue;
        }
        const a = first.toLowerCase() === key ? to : first;
        const b =
            spec.sheetTo === null ? null : spec.sheetTo.toLowerCase() === key ? to : spec.sheetTo;
        out += `${sheetPrefix(a, b)}!${splitPrefix(t.text)[1]}`;
    }
    return "=" + out + body.slice(at);
}

/** Rewrites structured references such as `Sales[Qty]` to a renamed table. */
export function renameTableInFormula(text: string, from: string, to: string): string {
    if (!text.startsWith("=")) return text;
    const body = text.slice(1);
    const toks = safeTokens(body);
    if (!toks) return text;
    const key = from.toLowerCase();
    let out = "";
    let at = 0;
    for (const t of toks) {
        out += body.slice(at, t.start);
        at = t.end;
        const bracket = t.text.indexOf("[");
        const named = t.type === "struct" && bracket > 0;
        out +=
            named && t.text.slice(0, bracket).toLowerCase() === key
                ? to + t.text.slice(bracket)
                : t.text;
    }
    return "=" + out + body.slice(at);
}

/** A sheet or a span of sheets as a reference writes it, quoted when needed. */
function sheetPrefix(a: string, b: string | null): string {
    if (b === null || a.toLowerCase() === b.toLowerCase()) return quoteSheet(a);
    const plain = (s: string) => quoteSheet(s) === s;
    return plain(a) && plain(b) ? `${a}:${b}` : `'${`${a}:${b}`.replace(/'/g, "''")}'`;
}

/**
 * Rewrites 3-D references for a sheet about to be deleted. When the sheet is one end of a span,
 * the span shrinks to the next sheet inward, as Excel does: deleting Mar turns `Jan:Mar!B2` into
 * `Jan:Feb!B2`. `order` is every sheet in tab order, before the deletion.
 */
export function removeSheetFromFormula(text: string, removed: string, order: string[]): string {
    if (!text.startsWith("=")) return text;
    const body = text.slice(1);
    const toks = safeTokens(body);
    if (!toks) return text;
    const names = order.map((n) => n.toLowerCase());
    const key = removed.toLowerCase();
    let out = "";
    let at = 0;
    for (const t of toks) {
        out += body.slice(at, t.start);
        at = t.end;
        const spec = t.ref;
        const from = spec?.sheet?.toLowerCase();
        const to = spec?.sheetTo?.toLowerCase();
        const i = from === undefined ? -1 : names.indexOf(from);
        const j = to === undefined ? -1 : names.indexOf(to);
        if (t.type !== "ref" || i < 0 || j < 0 || i === j || (from !== key && to !== key)) {
            out += t.text;
            continue;
        }
        const step = i < j ? 1 : -1;
        const a = order[from === key ? i + step : i] ?? removed;
        const b = order[to === key ? j - step : j] ?? removed;
        out += `${sheetPrefix(a, b)}!${splitPrefix(t.text)[1]}`;
    }
    return "=" + out + body.slice(at);
}

export interface FormulaRef {
    text: string;
    start: number;
    end: number;
    sheet: string | null;
    r1: number;
    c1: number;
    r2: number;
    c2: number;
}

/** The references in a formula with their positions in the text, for colouring them in the grid. */
export function formulaRefs(text: string): FormulaRef[] {
    const offset = text.startsWith("=") ? 1 : 0;
    const toks = safeTokens(text.slice(offset)) ?? [];
    return toks.flatMap((t) =>
        t.type === "ref" && t.ref
            ? [
                  {
                      text: t.text,
                      start: t.start + offset,
                      end: t.end + offset,
                      sheet: t.ref.sheet,
                      r1: t.ref.r1,
                      c1: t.ref.c1,
                      r2: t.ref.r2,
                      c2: t.ref.c2,
                  },
              ]
            : [],
    );
}

/** Rows or columns inserted or deleted on one sheet. `at` is the first index, counted from 0. */
export interface StructuralEdit {
    sheet: string;
    axis: "rows" | "cols";
    at: number;
    count: number;
    insert: boolean;
}

/**
 * Where a span of rows or columns ends up after an edit, as Excel moves it: inserts inside the
 * span widen it, deletes shrink it, and a span that is deleted entirely is null.
 */
export function editSpan(lo: number, hi: number, edit: StructuralEdit): [number, number] | null {
    const { at, count } = edit;
    if (edit.insert) {
        const max = edit.axis === "rows" ? MAX_ROWS : MAX_COLS;
        const a = lo >= at ? lo + count : lo;
        const b = hi >= at ? hi + count : hi;
        return b >= max ? null : [a, b];
    }
    const last = at + count - 1;
    const a = lo < at ? lo : lo > last ? lo - count : at;
    const b = hi < at ? hi : hi > last ? hi - count : at - 1;
    return b < a ? null : [a, b];
}

/** A reference's text at new coordinates, keeping its sheet prefix, `$` flags and kind. */
function refText(t: Token, spec: RefSpec, r1: number, c1: number, r2: number, c2: number): string {
    const [ac1, ar1, ac2, ar2] = spec.abs;
    const col = (c: number, abs: boolean) => (abs ? "$" : "") + colName(c);
    const row = (r: number, abs: boolean) => (abs ? "$" : "") + String(r + 1);
    const [prefix] = splitPrefix(t.text);
    const op = `${spec.trim === "start" || spec.trim === "both" ? "." : ""}:${
        spec.trim === "end" || spec.trim === "both" ? "." : ""
    }`;
    const ref =
        spec.kind === "cols"
            ? `${col(c1, ac1)}${op}${col(c2, ac2)}`
            : spec.kind === "rows"
              ? `${row(r1, ar1)}:${row(r2, ar2)}`
              : spec.kind === "cell"
                ? col(c1, ac1) + row(r1, ar1)
                : `${col(c1, ac1)}${row(r1, ar1)}${op}${col(c2, ac2)}${row(r2, ar2)}`;
    return prefix + ref + (t.spill ? "#" : "");
}

/**
 * Calls `rewrite` for each plain reference to `sheet` in a formula on sheet `home`, and puts back
 * the text it returns. 3-D references are left alone.
 */
function mapRefs(
    text: string,
    sheet: string,
    home: string,
    rewrite: (t: Token, spec: RefSpec) => string,
): string {
    if (!text.startsWith("=")) return text;
    const body = text.slice(1);
    const toks = safeTokens(body);
    if (!toks) return text;
    const target = sheet.toLowerCase();
    let out = "";
    let at = 0;
    for (const t of toks) {
        out += body.slice(at, t.start);
        at = t.end;
        const spec = t.ref;
        const on = spec && (spec.sheet ?? home).toLowerCase() === target;
        out += t.type === "ref" && spec && on && spec.sheetTo === null ? rewrite(t, spec) : t.text;
    }
    return "=" + out + body.slice(at);
}

/**
 * Rewrites the references in a formula on sheet `home` after rows or columns are inserted or
 * deleted. A reference to deleted cells becomes #REF!. Text inside INDIRECT is left alone, as in
 * Excel.
 */
export function editFormulaForStructure(text: string, edit: StructuralEdit, home: string): string {
    const rows = edit.axis === "rows";
    return mapRefs(text, edit.sheet, home, (t, spec) => {
        if ((rows && spec.kind === "cols") || (!rows && spec.kind === "rows")) return t.text;
        const span = editSpan(rows ? spec.r1 : spec.c1, rows ? spec.r2 : spec.c2, edit);
        if (!span) return "#REF!";
        return rows
            ? refText(t, spec, span[0], spec.c1, span[1], spec.c2)
            : refText(t, spec, spec.r1, span[0], spec.r2, span[1]);
    });
}

/** A block of cells cut and pasted elsewhere on the same sheet, by `dr` rows and `dc` columns. */
export interface BlockMove {
    sheet: string;
    r1: number;
    c1: number;
    r2: number;
    c2: number;
    dr: number;
    dc: number;
}

/**
 * Rewrites a formula on sheet `home` after a cut and paste, as Excel does: a reference that lies
 * wholly inside the cut block follows it, and one wholly inside the cells the paste overwrote
 * becomes #REF!. Everything else, including the moved formulas' other references, stays put.
 */
export function moveFormulaRefs(text: string, move: BlockMove, home: string): string {
    const within = (spec: RefSpec, dr: number, dc: number) =>
        spec.r1 >= move.r1 + dr &&
        spec.r2 <= move.r2 + dr &&
        spec.c1 >= move.c1 + dc &&
        spec.c2 <= move.c2 + dc;
    return mapRefs(text, move.sheet, home, (t, spec) => {
        if (spec.kind === "cols" || spec.kind === "rows") return t.text;
        if (within(spec, 0, 0)) {
            const { r1, c1, r2, c2 } = spec;
            return refText(t, spec, r1 + move.dr, c1 + move.dc, r2 + move.dr, c2 + move.dc);
        }
        return within(spec, move.dr, move.dc) ? "#REF!" : t.text;
    });
}
