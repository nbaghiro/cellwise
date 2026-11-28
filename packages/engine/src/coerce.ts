import { parseDateTimeText } from "./dates";
import { CellError, ERR, type Scalar } from "./values";

const NUMBER =
    /^([+-])?\s*(\$)?\s*([+-])?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?\s*(%)?$/;

/** Reads text as a number the way Excel coerces it: digits, separators, currency, percent, dates. */
export function parseNumberText(text: string): number | null {
    let s = text.trim();
    if (s === "") return null;
    let negate = false;
    const paren = /^\((.*)\)$/.exec(s);
    if (paren?.[1] !== undefined) {
        s = paren[1].trim();
        negate = true;
    }
    const m = NUMBER.exec(s);
    if (m?.[4]) {
        let n = Number(m[4].replace(/,/g, ""));
        if (m[5]) n *= Math.pow(10, Number(m[5]));
        if (m[6]) n /= 100;
        if (m[1] === "-" || m[3] === "-") n = -n;
        if (negate) n = -n;
        return Number.isFinite(n) ? n : null;
    }
    if (negate) return null;
    return parseDateTimeText(s);
}

export function toNumber(v: Scalar): number {
    if (typeof v === "number") return v;
    if (v === null) return 0;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (v instanceof CellError) throw v;
    const n = parseNumberText(v);
    if (n === null) throw ERR.VALUE;
    return n;
}

export function toBool(v: Scalar): boolean {
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v !== 0;
    if (v === null) return false;
    if (v instanceof CellError) throw v;
    const u = v.toUpperCase();
    if (u === "TRUE") return true;
    if (u === "FALSE") return false;
    throw ERR.VALUE;
}

/** Rounds to the 15 significant digits Excel keeps. */
export function round15(n: number): number {
    if (n === 0 || !Number.isFinite(n)) return n;
    return Number(n.toPrecision(15));
}

function expForm(n: number): string {
    const [mant = "0", exp = "0"] = n.toExponential(14).split("e");
    const m = mant.replace(/\.?0+$/, "");
    const e = Number(exp);
    return `${m}E${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
}

/** A number as text in the General format (as in `=A1&""`). */
export function numberToText(n: number): string {
    if (n === 0) return "0";
    const p = round15(n);
    const a = Math.abs(p);
    if (a >= 1e15 || a < 1e-9) return expForm(p);
    if (Number.isInteger(p)) return String(p);
    const digits = Math.max(0, 14 - Math.floor(Math.log10(a)));
    return p.toFixed(Math.min(digits, 100)).replace(/\.?0+$/, "");
}

export function toText(v: Scalar): string {
    if (typeof v === "string") return v;
    if (v === null) return "";
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    if (v instanceof CellError) throw v;
    return numberToText(v);
}

function typeRank(v: Scalar): number {
    if (typeof v === "number") return 0;
    if (typeof v === "string") return 1;
    return 2;
}

/** Orders two non-error scalars as Excel's comparison operators do: numbers, then text, then logicals. */
export function compareScalars(a: Scalar, b: Scalar): number {
    let x = a;
    let y = b;
    if (x === null && y === null) return 0;
    x ??= typeof y === "number" ? 0 : typeof y === "boolean" ? false : "";
    y ??= typeof x === "number" ? 0 : typeof x === "boolean" ? false : "";
    const rx = typeRank(x);
    const ry = typeRank(y);
    if (rx !== ry) return rx < ry ? -1 : 1;
    if (typeof x === "number" && typeof y === "number") {
        if (x === y) return 0;
        const d = x - y;
        if (Math.abs(d) > 1e-13 * Math.max(Math.abs(x), Math.abs(y))) return d < 0 ? -1 : 1;
        const p = round15(x);
        const q = round15(y);
        return p === q ? 0 : p < q ? -1 : 1;
    }
    if (typeof x === "string" && typeof y === "string") {
        const p = x.toLowerCase();
        const q = y.toLowerCase();
        return p === q ? 0 : p < q ? -1 : 1;
    }
    return x === y ? 0 : x ? 1 : -1;
}

export function firstError(...vs: Scalar[]): CellError | undefined {
    for (const v of vs) if (v instanceof CellError) return v;
    return undefined;
}
