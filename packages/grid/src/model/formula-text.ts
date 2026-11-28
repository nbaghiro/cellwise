// Formula text as the grid edits it: finding references for colouring and point mode, shifting
// them for fill and paste, cycling $ with F4, and tidying a formula on commit. None of this
// evaluates anything.
import { columnIndex, columnName, sheetPrefix } from "./address";

export type TokenKind = "ref" | "fn" | "name" | "str" | "num" | "op" | "space" | "other";

export interface Token {
    readonly kind: TokenKind;
    readonly text: string;
    /** Offsets into the formula body, the text after "=". */
    readonly start: number;
    readonly end: number;
    /** For a ref: the sheet name when it has one. */
    readonly sheet?: string;
    /** For a ref: the A1 part, such as "$B$2" or "B2:C5". */
    readonly ref?: string;
}

const CELL = String.raw`\$?[A-Za-z]{1,3}\$?\d{1,7}`;
const SHEET = String.raw`(?:'((?:[^']|'')+)'|([A-Za-z_][A-Za-z0-9_.]*))!`;
const REF = new RegExp(String.raw`^(?:${SHEET})?(${CELL}(?::${CELL})?)`);
const NUMBER = /^\d+(?:\.\d+)?(?:e[+-]?\d+)?%?|^\.\d+%?/i;
const IDENT = /^[A-Za-z_][A-Za-z0-9_.]*/;

/** Splits a formula body (the text after "=") into tokens. */
export function tokenize(body: string): Token[] {
    const out: Token[] = [];
    let i = 0;
    const push = (kind: TokenKind, end: number, extra: Partial<Token> = {}) => {
        out.push({ kind, text: body.slice(i, end), start: i, end, ...extra });
        i = end;
    };
    while (i < body.length) {
        const rest = body.slice(i);
        const ch = body[i] ?? "";
        if (/\s/.test(ch)) {
            push("space", i + (/^\s+/.exec(rest)?.[0].length ?? 1));
            continue;
        }
        if (ch === '"') {
            let j = i + 1;
            while (j < body.length) {
                if (body[j] === '"' && body[j + 1] === '"') j += 2;
                else if (body[j] === '"') break;
                else j++;
            }
            push("str", Math.min(body.length, j + 1));
            continue;
        }
        const prev = out.at(-1);
        const afterWord = prev !== undefined && /[A-Za-z0-9_.]$/.test(prev.text);
        const ref = afterWord ? null : REF.exec(rest);
        if (ref?.[3] && !/^[A-Za-z0-9_(!]/.test(rest.slice(ref[0].length))) {
            const sheet = ref[1] !== undefined ? ref[1].replace(/''/g, "'") : ref[2];
            push("ref", i + ref[0].length, {
                ref: ref[3],
                ...(sheet !== undefined ? { sheet } : {}),
            });
            continue;
        }
        const num = NUMBER.exec(rest);
        if (num && !afterWord) {
            push("num", i + num[0].length);
            continue;
        }
        const id = IDENT.exec(rest);
        if (id) {
            const next = rest.slice(id[0].length).trimStart();
            push(next.startsWith("(") ? "fn" : "name", i + id[0].length);
            continue;
        }
        const two = rest.slice(0, 2);
        if (two === "<=" || two === ">=" || two === "<>") {
            push("op", i + 2);
            continue;
        }
        push("+-*/^&=<>(),:;%#{}".includes(ch) ? "op" : "other", i + 1);
    }
    return out;
}

const isFormula = (text: string) => text.startsWith("=");

/** The references in a formula, with offsets into the whole text (including the "="). */
export function formulaRefs(text: string): Token[] {
    if (!isFormula(text)) return [];
    return tokenize(text.slice(1))
        .filter((t) => t.kind === "ref")
        .map((t) => ({ ...t, start: t.start + 1, end: t.end + 1 }));
}

/** A key that is the same for B2, $B$2 and b2 on the same sheet, for colouring. */
export const refKey = (token: Token): string =>
    `${token.sheet?.toUpperCase() ?? ""}!${(token.ref ?? "").replace(/\$/g, "").toUpperCase()}`;

/** Colour slot for each reference: the same reference keeps its colour, new ones take the next. */
export function refColourSlots(text: string): Map<string, number> {
    const slots = new Map<string, number>();
    for (const token of formulaRefs(text)) {
        const key = refKey(token);
        if (!slots.has(key)) slots.set(key, slots.size);
    }
    return slots;
}

const PART = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/;

function shiftPart(part: string, dr: number, dc: number): string | null {
    const m = PART.exec(part);
    if (!m?.[2] || !m[4]) return part;
    const col = m[1] ? columnIndex(m[2]) : columnIndex(m[2]) + dc;
    const row = m[3] ? Number(m[4]) : Number(m[4]) + dr;
    if (col < 0 || row < 1) return null;
    return `${m[1] ?? ""}${columnName(col)}${m[3] ?? ""}${String(row)}`;
}

/**
 * Moves relative references by dr rows and dc columns, as fill and paste do. Anchored parts ($)
 * stay. A reference pushed off the sheet becomes #REF!, as in Excel. Constants come back as they are.
 */
export function shiftFormula(text: string, dr: number, dc: number): string {
    if (!isFormula(text) || (dr === 0 && dc === 0)) return text;
    let out = text;
    for (const token of formulaRefs(text).reverse()) {
        const parts = (token.ref ?? "").split(":").map((p) => shiftPart(p, dr, dc));
        const moved = parts.some((p) => p === null)
            ? "#REF!"
            : (token.sheet !== undefined ? sheetPrefix(token.sheet) : "") + parts.join(":");
        out = out.slice(0, token.start) + moved + out.slice(token.end);
    }
    return out;
}

const NEXT_ANCHOR: Record<string, [boolean, boolean]> = {
    "00": [true, true],
    "11": [false, true],
    "01": [true, false],
    "10": [false, false],
};

/**
 * F4: cycles the reference at the caret through $B$2, B$2, $B2 and B2. Returns the new text and
 * caret; the text comes back unchanged when there is no reference.
 */
export function cycleRef(text: string, caret: number): { text: string; caret: number } {
    const refs = formulaRefs(text);
    const token =
        refs.find((t) => caret >= t.start && caret <= t.end) ??
        refs.filter((t) => t.end <= caret).at(-1) ??
        refs.at(-1);
    if (!token?.ref) return { text, caret };
    const parts = token.ref.split(":");
    const first = PART.exec(parts[0] ?? "");
    const state = `${first?.[1] ? "1" : "0"}${first?.[3] ? "1" : "0"}`;
    const [colAbs, rowAbs] = NEXT_ANCHOR[state] ?? [true, true];
    const fixed = parts
        .map((p) => {
            const m = PART.exec(p);
            if (!m?.[2] || !m[4]) return p;
            return `${colAbs ? "$" : ""}${m[2]}${rowAbs ? "$" : ""}${m[4]}`;
        })
        .join(":");
    const prefix = token.text.slice(0, token.text.length - token.ref.length);
    const replacement = prefix + fixed;
    return {
        text: text.slice(0, token.start) + replacement + text.slice(token.end),
        caret: token.start + replacement.length,
    };
}

/** Closes open brackets and upper-cases function names and references, as Excel does on Enter. */
export function tidyFormula(text: string): string {
    if (!isFormula(text)) return text;
    let depth = 0;
    let open = false;
    let body = "";
    for (const t of tokenize(text.slice(1))) {
        if (t.kind === "str" && !(t.text.length > 1 && t.text.endsWith('"'))) open = true;
        if (t.kind === "op" && t.text === "(") depth++;
        if (t.kind === "op" && t.text === ")") depth = Math.max(0, depth - 1);
        if (t.kind === "fn") body += t.text.toUpperCase();
        else if (t.kind === "ref" && t.ref)
            body += t.text.slice(0, t.text.length - t.ref.length) + t.ref.toUpperCase();
        else body += t.text;
    }
    return `=${body}${open ? '"' : ""}${")".repeat(depth)}`;
}

/** True when the caret sits where a clicked reference would go: after "=", an operator or "(". */
export function canInsertRef(text: string, caret: number): boolean {
    if (!isFormula(text)) return false;
    const before = text.slice(0, caret).trimEnd();
    return /[=+\-*/^&,(<>:;]$/.test(before);
}
