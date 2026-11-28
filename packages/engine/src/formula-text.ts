// Editing helpers that work on a formula's text: tidying, filling, F4 and sheet renames.

import { colIndex, colName, MAX_COLS, MAX_ROWS, quoteSheet } from "./address";
import { ParseError, type Token, tokenize } from "./parser";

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
        const parts = rest.split(":").map((p) => shiftPart(p, dr, dc));
        out += parts.some((p) => p === null)
            ? "#REF!"
            : prefix + parts.join(":") + (spill ? "#" : "");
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
        const spec = t.ref;
        const first = spec?.sheet ?? null;
        if (t.type !== "ref" || !spec || first === null) {
            out += t.text;
            continue;
        }
        const a = first.toLowerCase() === key ? to : first;
        const b =
            spec.sheetTo === null ? null : spec.sheetTo.toLowerCase() === key ? to : spec.sheetTo;
        const [, rest] = splitPrefix(t.text);
        const plain = (s: string) => quoteSheet(s) === s;
        const sheets =
            b === null
                ? quoteSheet(a)
                : plain(a) && plain(b)
                  ? `${a}:${b}`
                  : `'${`${a}:${b}`.replace(/'/g, "''")}'`;
        out += `${sheets}!${rest}`;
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
