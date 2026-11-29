import { colIndex, MAX_COLS, MAX_ROWS } from "./address";
import { type CellError, errorFromCode, type Scalar } from "./values";

export class ParseError extends Error {
    readonly at: number;
    constructor(message: string, at: number) {
        super(message);
        this.at = at;
    }
}

/** A reference as written. Rows and columns are zero-based; whole columns or rows span the sheet. */
export interface RefSpec {
    sheet: string | null;
    sheetTo: string | null;
    kind: "cell" | "range" | "cols" | "rows";
    r1: number;
    c1: number;
    r2: number;
    c2: number;
    /** `$` flags for the start and end: [col1, row1, col2, row2]. */
    abs: [boolean, boolean, boolean, boolean];
    /** A trim reference, `A2.:A9`, `A2:.A9` or `A2.:.A9`, drops blank rows or columns at that end. */
    trim?: "start" | "end" | "both";
}

/** The trim a range operator such as `.:` asks for, or undefined for a plain `:`. */
function trimOf(op: string): RefSpec["trim"] {
    const start = op.startsWith(".");
    const end = op.endsWith(".");
    return start && end ? "both" : start ? "start" : end ? "end" : undefined;
}

/** A range operator at the start of `s`: `:`, `.:`, `:.` or `.:.`. */
const RANGE_OP = /^\.?:\.?/;

export type TokenType =
    | "num"
    | "str"
    | "bool"
    | "err"
    | "ref"
    | "name"
    | "struct"
    | "op"
    | "paren"
    | "comma"
    | "semi"
    | "brace"
    | "space";

export interface Token {
    type: TokenType;
    text: string;
    start: number;
    end: number;
    ref?: RefSpec;
    spill?: boolean;
    /** For a name written with a sheet, as in `Sheet2!Rate`: the sheet. */
    sheet?: string;
}

const SHEET_PREFIX = /^(?:'((?:[^']|'')+)'|([A-Za-z_À-￿][\w.À-￿]*)(?::([A-Za-z_À-￿][\w.À-￿]*))?)!/;
const CELL = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})/;
const COLS = /^(\$?)([A-Za-z]{1,3})(\.?:\.?)(\$?)([A-Za-z]{1,3})(?![\w(])/;
const ROWS = /^(\$?)(\d{1,7}):(\$?)(\d{1,7})(?![\w.(])/;
const NUM = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
const IDENT = /^[A-Za-z_\\À-￿][\w.\\À-￿]*/;
const ERROR_LIT = /^#(?:NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|SPILL!|CALC!)/i;

function cellAt(m: RegExpExecArray): { r: number; c: number; ac: boolean; ar: boolean } | null {
    const c = colIndex(m[2] ?? "");
    const r = Number(m[4]) - 1;
    if (c >= MAX_COLS || r < 0 || r >= MAX_ROWS) return null;
    return { r, c, ac: m[1] === "$", ar: m[3] === "$" };
}

/** Reads a reference (with an optional sheet prefix) at the start of `s`. */
function readRef(s: string): { len: number; ref: RefSpec } | null {
    let sheet: string | null = null;
    let sheetTo: string | null = null;
    let i = 0;
    const sp = SHEET_PREFIX.exec(s);
    if (sp) {
        sheet = sp[1] !== undefined ? sp[1].replace(/''/g, "'") : (sp[2] ?? null);
        sheetTo = sp[3] ?? null;
        if (sp[1] !== undefined && sheet?.includes(":")) {
            const [a, b] = sheet.split(":");
            sheet = a ?? null;
            sheetTo = b ?? null;
        }
        i = sp[0].length;
    }
    const rest = s.slice(i);
    const cols = COLS.exec(rest);
    if (cols) {
        const c1 = colIndex(cols[2] ?? "");
        const c2 = colIndex(cols[5] ?? "");
        const trim = trimOf(cols[3] ?? ":");
        if (c1 < MAX_COLS && c2 < MAX_COLS) {
            return {
                len: i + cols[0].length,
                ref: {
                    sheet,
                    sheetTo,
                    kind: "cols",
                    r1: 0,
                    c1: Math.min(c1, c2),
                    r2: MAX_ROWS - 1,
                    c2: Math.max(c1, c2),
                    abs: [cols[1] === "$", true, cols[4] === "$", true],
                    ...(trim ? { trim } : {}),
                },
            };
        }
    }
    const rows = ROWS.exec(rest);
    if (rows) {
        const r1 = Number(rows[2]) - 1;
        const r2 = Number(rows[4]) - 1;
        if (r1 >= 0 && r2 >= 0 && r1 < MAX_ROWS && r2 < MAX_ROWS) {
            return {
                len: i + rows[0].length,
                ref: {
                    sheet,
                    sheetTo,
                    kind: "rows",
                    r1: Math.min(r1, r2),
                    c1: 0,
                    r2: Math.max(r1, r2),
                    c2: MAX_COLS - 1,
                    abs: [true, rows[1] === "$", true, rows[3] === "$"],
                },
            };
        }
    }
    const a = CELL.exec(rest);
    if (!a) return null;
    const p = cellAt(a);
    if (!p) return null;
    let len = a[0].length;
    const op = RANGE_OP.exec(rest.slice(len))?.[0];
    if (/^[\w(.]/.test(rest.slice(len))) {
        // Followed by more name characters or "(" it's a name or a function, unless a range follows.
        if (!op) return null;
    }
    if (op) {
        const b = CELL.exec(rest.slice(len + op.length));
        const q = b ? cellAt(b) : null;
        if (b && q && !/^[\w(.]/.test(rest.slice(len + op.length + b[0].length))) {
            len += op.length + b[0].length;
            const trim = trimOf(op);
            return {
                len: i + len,
                ref: {
                    sheet,
                    sheetTo,
                    kind: "range",
                    r1: Math.min(p.r, q.r),
                    c1: Math.min(p.c, q.c),
                    r2: Math.max(p.r, q.r),
                    c2: Math.max(p.c, q.c),
                    abs: [p.ac, p.ar, q.ac, q.ar],
                    ...(trim ? { trim } : {}),
                },
            };
        }
        if (/^[\w(.]/.test(rest.slice(a[0].length))) return null;
    }
    return {
        len: i + len,
        ref: {
            sheet,
            sheetTo,
            kind: "cell",
            r1: p.r,
            c1: p.c,
            r2: p.r,
            c2: p.c,
            abs: [p.ac, p.ar, p.ac, p.ar],
        },
    };
}

function readBracket(src: string, from: number): number {
    let depth = 0;
    for (let j = from; j < src.length; j++) {
        const ch = src[j];
        if (ch === "'") {
            j++;
            continue;
        }
        if (ch === "[") depth++;
        else if (ch === "]") {
            depth--;
            if (depth === 0) return j + 1;
        }
    }
    throw new ParseError("Unclosed bracket", from);
}

export function tokenize(src: string): Token[] {
    const out: Token[] = [];
    let i = 0;
    const push = (type: TokenType, start: number, end: number, extra?: Partial<Token>) => {
        out.push({ type, text: src.slice(start, end), start, end, ...extra });
        i = end;
    };
    while (i < src.length) {
        const ch = src.charAt(i);
        const rest = src.slice(i);
        if (/\s/.test(ch)) {
            let j = i;
            while (j < src.length && /\s/.test(src.charAt(j))) j++;
            push("space", i, j);
            continue;
        }
        if (ch === '"') {
            let j = i + 1;
            for (;;) {
                if (j >= src.length) throw new ParseError("Unclosed string", i);
                if (src[j] === '"') {
                    if (src[j + 1] === '"') {
                        j += 2;
                        continue;
                    }
                    break;
                }
                j++;
            }
            push("str", i, j + 1);
            continue;
        }
        if (ch === "#") {
            const m = ERROR_LIT.exec(rest);
            if (m) {
                push("err", i, i + m[0].length);
                continue;
            }
        }
        const ref = readRef(rest);
        if (ref) {
            const end = i + ref.len;
            const spill = src[end] === "#" && ref.ref.kind === "cell";
            push("ref", i, spill ? end + 1 : end, { ref: ref.ref, spill });
            continue;
        }
        const qualified = SHEET_PREFIX.exec(rest);
        if (qualified && !qualified[3]) {
            const id = IDENT.exec(rest.slice(qualified[0].length));
            const end = i + qualified[0].length + (id?.[0].length ?? 0);
            if (id && src[end] !== "[" && src[end] !== "(") {
                const sheet = qualified[1]?.replace(/''/g, "'") ?? qualified[2] ?? "";
                push("name", i, end, { sheet });
                continue;
            }
        }
        const num = NUM.exec(rest);
        if (num) {
            push("num", i, i + num[0].length);
            continue;
        }
        if (ch === "'") {
            throw new ParseError("Unexpected quote", i);
        }
        const id = IDENT.exec(rest);
        if (id) {
            const end = i + id[0].length;
            if (src[end] === "[") {
                push("struct", i, readBracket(src, end));
                continue;
            }
            const u = id[0].toUpperCase();
            if ((u === "TRUE" || u === "FALSE") && src[end] !== "(") push("bool", i, end);
            else push("name", i, end);
            continue;
        }
        if (ch === "[") {
            push("struct", i, readBracket(src, i));
            continue;
        }
        const two = src.slice(i, i + 2);
        if (two === "<=" || two === ">=" || two === "<>") {
            push("op", i, i + 2);
            continue;
        }
        if ("+-*/^&=<>:%@".includes(ch)) {
            push("op", i, i + 1);
            continue;
        }
        if (ch === "(" || ch === ")") {
            push("paren", i, i + 1);
            continue;
        }
        if (ch === "{" || ch === "}") {
            push("brace", i, i + 1);
            continue;
        }
        if (ch === ",") {
            push("comma", i, i + 1);
            continue;
        }
        if (ch === ";") {
            push("semi", i, i + 1);
            continue;
        }
        throw new ParseError(`Unexpected character ${ch}`, i);
    }
    return out;
}

export type BinOp = "+" | "-" | "*" | "/" | "^" | "&" | "=" | "<>" | "<" | ">" | "<=" | ">=";

export type Ast =
    | { t: "num"; v: number }
    | { t: "str"; v: string }
    | { t: "bool"; v: boolean }
    | { t: "err"; v: CellError }
    | { t: "missing" }
    | { t: "ref"; ref: RefSpec }
    | { t: "spill"; ref: RefSpec }
    | { t: "range"; l: Ast; r: Ast }
    /** `A1:C1 B1:B3`: the cells two references share. */
    | { t: "isect"; l: Ast; r: Ast }
    /** `(A1,C3)`: several references as one. */
    | { t: "union"; items: Ast[] }
    | { t: "name"; name: string; sheet?: string }
    | { t: "struct"; table: string | null; spec: string }
    | { t: "call"; name: string; args: Ast[] }
    | { t: "invoke"; fn: Ast; args: Ast[] }
    | { t: "un"; op: "-" | "+" | "@"; e: Ast }
    | { t: "pct"; e: Ast }
    | { t: "bin"; op: BinOp; l: Ast; r: Ast }
    | { t: "array"; rows: Scalar[][] };

const PREC: Record<BinOp, number> = {
    "=": 1,
    "<>": 1,
    "<": 1,
    ">": 1,
    "<=": 1,
    ">=": 1,
    "&": 2,
    "+": 3,
    "-": 3,
    "*": 4,
    "/": 4,
    "^": 5,
};

const isBinOp = (s: string): s is BinOp => s in PREC;

export function normalizeFunctionName(name: string): string {
    return name
        .toUpperCase()
        .replace(/^_XLFN\.(_XLWS\.)?/, "")
        .replace(/^_XLL\./, "");
}

/** Parses a formula body (without the leading "="). */
export function parse(src: string): Ast {
    const toks = tokenize(src).filter((t) => t.type !== "space");
    let p = 0;
    const peek = (): Token | undefined => toks[p];
    const fail = (msg: string): never => {
        throw new ParseError(msg, peek()?.start ?? src.length);
    };
    const isText = (t: Token | undefined, text: string) => t?.text === text && t.type !== "str";

    function args(): Ast[] {
        const list: Ast[] = [];
        if (isText(peek(), ")")) {
            p++;
            return list;
        }
        for (;;) {
            const t = peek();
            if (t?.type === "comma" || isText(t, ")")) list.push({ t: "missing" });
            else list.push(expr(0));
            const next = peek();
            if (next?.type === "comma") {
                p++;
                continue;
            }
            if (isText(next, ")")) {
                p++;
                return list;
            }
            fail("Expected , or )");
        }
    }

    function arrayConst(): Ast {
        const rows: Scalar[][] = [[]];
        for (;;) {
            let t = peek();
            let sign = 1;
            while (t?.type === "op" && (t.text === "-" || t.text === "+")) {
                if (t.text === "-") sign = -sign;
                p++;
                t = peek();
            }
            if (!t) return fail("Unclosed array");
            p++;
            let v: Scalar;
            if (t.type === "num") v = sign * Number(t.text);
            else if (t.type === "str") v = t.text.slice(1, -1).replace(/""/g, '"');
            else if (t.type === "bool") v = t.text.toUpperCase() === "TRUE";
            else if (t.type === "err") v = errorFromCode(t.text) ?? fail("Bad error");
            else return fail("Arrays hold constants only");
            rows.at(-1)?.push(v);
            const n = peek();
            p++;
            if (n?.type === "comma") continue;
            if (n?.type === "semi") {
                rows.push([]);
                continue;
            }
            if (n?.type === "brace" && n.text === "}") break;
            return fail("Expected , ; or }");
        }
        const w = rows[0]?.length ?? 0;
        if (rows.some((r) => r.length !== w)) fail("Array rows differ in length");
        return { t: "array", rows };
    }

    function primary(): Ast {
        const t = peek();
        if (!t) return fail("Unexpected end");
        p++;
        switch (t.type) {
            case "num":
                return { t: "num", v: Number(t.text) };
            case "str":
                return { t: "str", v: t.text.slice(1, -1).replace(/""/g, '"') };
            case "bool":
                return { t: "bool", v: t.text.toUpperCase() === "TRUE" };
            case "err":
                return { t: "err", v: errorFromCode(t.text) ?? fail("Bad error") };
            case "ref": {
                const ref = t.ref ?? fail("Bad reference");
                return t.spill ? { t: "spill", ref } : { t: "ref", ref };
            }
            case "struct": {
                const b = t.text.indexOf("[");
                return {
                    t: "struct",
                    table: b > 0 ? t.text.slice(0, b) : null,
                    spec: t.text.slice(b),
                };
            }
            case "name": {
                const name =
                    t.sheet === undefined ? t.text : t.text.slice(t.text.lastIndexOf("!") + 1);
                if (t.sheet !== undefined)
                    return { t: "name", name: name.toUpperCase(), sheet: t.sheet };
                if (isText(peek(), "(")) {
                    p++;
                    return { t: "call", name: normalizeFunctionName(t.text), args: args() };
                }
                return { t: "name", name: t.text.toUpperCase() };
            }
            case "paren":
                if (t.text === "(") {
                    const e = expr(0);
                    if (peek()?.type === "comma") {
                        const items = [e];
                        while (peek()?.type === "comma") {
                            p++;
                            items.push(expr(0));
                        }
                        if (!isText(peek(), ")")) fail("Expected )");
                        p++;
                        return { t: "union", items };
                    }
                    if (!isText(peek(), ")")) fail("Expected )");
                    p++;
                    return e;
                }
                return fail("Unexpected )");
            case "brace":
                if (t.text === "{") return arrayConst();
                return fail("Unexpected }");
            case "op":
                if (t.text === "-" || t.text === "+" || t.text === "@") {
                    const op = t.text === "-" ? "-" : t.text === "+" ? "+" : "@";
                    return { t: "un", op, e: intersection() };
                }
                return fail(`Unexpected ${t.text}`);
            case "comma":
            case "semi":
            case "space":
                return fail("Unexpected separator");
        }
    }

    function postfix(): Ast {
        let e = primary();
        for (;;) {
            const t = peek();
            if (isText(t, ":")) {
                p++;
                e = { t: "range", l: e, r: primary() };
            } else if (isText(t, "%")) {
                p++;
                e = { t: "pct", e };
            } else if (isText(t, "(") && (e.t === "call" || e.t === "invoke")) {
                p++;
                e = { t: "invoke", fn: e, args: args() };
            } else return e;
        }
    }

    // A space between something that ends a reference and something that starts one.
    const ENDS: ReadonlySet<TokenType> = new Set(["ref", "name", "struct"]);
    function spaceIntersects(): boolean {
        const prev = toks[p - 1];
        const next = toks[p];
        if (!prev || !next || prev.end === next.start) return false;
        const ends = ENDS.has(prev.type) || isText(prev, ")");
        const starts = ENDS.has(next.type) || isText(next, "(");
        return ends && starts;
    }

    function intersection(): Ast {
        let e = postfix();
        while (spaceIntersects()) e = { t: "isect", l: e, r: postfix() };
        return e;
    }

    function expr(min: number): Ast {
        let left = intersection();
        for (;;) {
            const t = peek();
            if (t?.type !== "op" || !isBinOp(t.text)) return left;
            const op = t.text;
            const pr = PREC[op];
            if (pr < min) return left;
            p++;
            left = { t: "bin", op, l: left, r: expr(pr + 1) };
        }
    }

    if (toks.length === 0) fail("Empty formula");
    const ast = expr(0);
    if (p < toks.length) fail("Unexpected token");
    return ast;
}
