// Excel number format codes, for TEXT and for showing values in the grid.

import { numberToText, round15 } from "./coerce";
import { DAYS, MONTHS, ymdFromSerial } from "./dates";
import { CellError, ERR, type Scalar } from "./values";

function splitSections(code: string): string[] {
    const out: string[] = [];
    let cur = "";
    for (let i = 0; i < code.length; i++) {
        const ch = code.charAt(i);
        if (ch === '"') {
            const j = code.indexOf('"', i + 1);
            const end = j < 0 ? code.length : j;
            cur += code.slice(i, end + 1);
            i = end;
        } else if (ch === "\\" && i + 1 < code.length) {
            cur += code.slice(i, i + 2);
            i++;
        } else if (ch === "[") {
            const j = code.indexOf("]", i);
            const end = j < 0 ? code.length : j;
            cur += code.slice(i, end + 1);
            i = end;
        } else if (ch === ";") {
            out.push(cur);
            cur = "";
        } else cur += ch;
    }
    out.push(cur);
    return out;
}

type Tok =
    | { k: "lit"; v: string }
    | { k: "ph"; v: "0" | "#" | "?" }
    | { k: "dot" }
    | { k: "comma" }
    | { k: "pct" }
    | { k: "exp"; sign: boolean; digits: number }
    | { k: "at" }
    | { k: "date"; v: string };

const DATE_TOKEN = /^(yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|am\/pm|a\/p)/i;

function lex(section: string): { toks: Tok[]; isDate: boolean; elapsed: string | null } {
    const toks: Tok[] = [];
    let isDate = false;
    let elapsed: string | null = null;
    for (let i = 0; i < section.length;) {
        const ch = section.charAt(i);
        const rest = section.slice(i);
        if (ch === '"') {
            const j = section.indexOf('"', i + 1);
            const end = j < 0 ? section.length : j;
            toks.push({ k: "lit", v: section.slice(i + 1, end) });
            i = end + 1;
        } else if (ch === "\\") {
            toks.push({ k: "lit", v: section.charAt(i + 1) });
            i += 2;
        } else if (ch === "_") {
            toks.push({ k: "lit", v: " " });
            i += 2;
        } else if (ch === "*") {
            i += 2;
        } else if (ch === "[") {
            const j = section.indexOf("]", i);
            const inner = section.slice(i + 1, j < 0 ? section.length : j);
            if (/^(h+|m+|s+)$/i.test(inner)) {
                elapsed = inner.toLowerCase();
                isDate = true;
                toks.push({ k: "date", v: `[${elapsed}]` });
            }
            i = j < 0 ? section.length : j + 1;
        } else if (ch === "0" || ch === "#" || ch === "?") {
            toks.push({ k: "ph", v: ch });
            i++;
        } else if (ch === ".") {
            toks.push({ k: "dot" });
            i++;
        } else if (ch === ",") {
            toks.push({ k: "comma" });
            i++;
        } else if (ch === "%") {
            toks.push({ k: "pct" });
            i++;
        } else if (ch === "@") {
            toks.push({ k: "at" });
            i++;
        } else if (/^[eE][+-]/.test(rest)) {
            let j = i + 2;
            while (section.charAt(j) === "0" || section.charAt(j) === "#") j++;
            toks.push({ k: "exp", sign: rest.charAt(1) === "+", digits: j - i - 2 });
            i = j;
        } else if (/^general/i.test(rest)) {
            toks.push({ k: "lit", v: "\u0000" });
            i += 7;
        } else {
            const m = DATE_TOKEN.exec(rest);
            if (m) {
                toks.push({ k: "date", v: m[0].toLowerCase() });
                isDate = true;
                i += m[0].length;
            } else {
                toks.push({ k: "lit", v: ch });
                i++;
            }
        }
    }
    return { toks, isDate, elapsed };
}

function pad(n: number, width: number): string {
    return String(n).padStart(width, "0");
}

function formatDate(value: number, toks: Tok[]): string {
    if (value < 0) throw ERR.VALUE;
    const hasFraction = toks.some(
        (t, i) => t.k === "date" && t.v.startsWith("s") && toks[i + 1]?.k === "dot",
    );
    let serial = Math.floor(value);
    let secs = (value - serial) * 86400;
    if (!hasFraction) {
        secs = Math.round(secs);
        if (secs >= 86400) {
            serial += 1;
            secs = 0;
        }
    }
    const { y, m, d } = ymdFromSerial(serial);
    const dow = (((serial - 1) % 7) + 7) % 7;
    const hour = Math.floor(secs / 3600);
    const minute = Math.floor((secs % 3600) / 60);
    const second = Math.floor(secs % 60);
    const ampm = toks.some((t) => t.k === "date" && (t.v === "am/pm" || t.v === "a/p"));
    const dateToks = toks.filter((t): t is { k: "date"; v: string } => t.k === "date");
    const isMinute = (t: Tok): boolean => {
        const i = dateToks.indexOf(t as { k: "date"; v: string });
        const prev = dateToks[i - 1]?.v ?? "";
        const next = dateToks[i + 1]?.v ?? "";
        return prev.startsWith("h") || prev.startsWith("[h") || next.startsWith("s");
    };
    let out = "";
    for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (!t) continue;
        if (t.k === "lit") out += t.v;
        else if (t.k === "dot") {
            let digits = 0;
            while (toks[i + 1 + digits]?.k === "ph") digits++;
            if (digits) {
                out += "." + pad(Math.round((secs % 1) * Math.pow(10, digits)), digits);
                i += digits;
            } else out += ".";
        } else if (t.k === "ph" || t.k === "comma" || t.k === "pct") {
            out += t.k === "comma" ? "," : t.k === "pct" ? "%" : t.v;
        } else if (t.k === "date") {
            switch (t.v) {
                case "yyyy":
                    out += pad(y, 4);
                    break;
                case "yy":
                    out += pad(y % 100, 2);
                    break;
                case "mmmmm":
                    out += (MONTHS[m - 1] ?? "").charAt(0);
                    break;
                case "mmmm":
                    out += MONTHS[m - 1] ?? "";
                    break;
                case "mmm":
                    out += (MONTHS[m - 1] ?? "").slice(0, 3);
                    break;
                case "mm":
                    out += isMinute(t) ? pad(minute, 2) : pad(m, 2);
                    break;
                case "m":
                    out += isMinute(t) ? String(minute) : String(m);
                    break;
                case "dddd":
                    out += DAYS[dow] ?? "";
                    break;
                case "ddd":
                    out += (DAYS[dow] ?? "").slice(0, 3);
                    break;
                case "dd":
                    out += pad(d, 2);
                    break;
                case "d":
                    out += String(d);
                    break;
                case "hh":
                case "h": {
                    const h = ampm ? ((hour + 11) % 12) + 1 : hour;
                    out += t.v === "hh" ? pad(h, 2) : String(h);
                    break;
                }
                case "ss":
                    out += pad(second, 2);
                    break;
                case "s":
                    out += String(second);
                    break;
                case "am/pm":
                    out += hour < 12 ? "AM" : "PM";
                    break;
                case "a/p":
                    out += hour < 12 ? "A" : "P";
                    break;
                default: {
                    const total = value * 24;
                    if (t.v.startsWith("[h")) out += pad(Math.floor(total), t.v.length - 2);
                    else if (t.v.startsWith("[m"))
                        out += pad(Math.floor(total * 60), t.v.length - 2);
                    else out += pad(Math.floor(total * 3600), t.v.length - 2);
                }
            }
        }
    }
    return out;
}

function groupThousands(digits: string): string {
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function roundTo(x: number, places: number): number {
    const f = Math.pow(10, places);
    return Math.round(round15(x * f)) / f;
}

function formatNumber(value: number, toks: Tok[], signed: boolean): string {
    const expAt = toks.findIndex((t) => t.k === "exp");
    const dotAt = toks.findIndex((t) => t.k === "dot");
    const numEnd = expAt >= 0 ? expAt : toks.length;
    const intEnd = dotAt >= 0 && dotAt < numEnd ? dotAt : numEnd;
    const intPh: number[] = [];
    const fracPh: number[] = [];
    let grouping = false as boolean;
    let firstPh = -1;
    let lastPh = -1;
    toks.forEach((t, i) => {
        if (t.k !== "ph" || i >= numEnd) return;
        if (i < intEnd) intPh.push(i);
        else fracPh.push(i);
        if (firstPh < 0) firstPh = i;
        lastPh = i;
    });
    // A comma between integer placeholders groups thousands; each comma after the last digit
    // placeholder divides by 1,000, so "0.0,," shows 1500000 as 1.5.
    let scale = 0;
    toks.forEach((t, i) => {
        if (t.k !== "comma" || firstPh < 0 || i < firstPh || i >= numEnd) return;
        if (i > lastPh) scale++;
        else if (i < intEnd && intPh.some((p) => p > i)) grouping = true;
    });
    const pcts = toks.filter((t) => t.k === "pct").length;
    let x = (Math.abs(value) * Math.pow(100, pcts)) / Math.pow(1000, scale);

    let expText = "";
    if (expAt >= 0) {
        const e = toks[expAt];
        const intCount = Math.max(1, intPh.length);
        let exp = x === 0 ? 0 : Math.floor(Math.log10(x)) - (intCount - 1);
        let mant = x / Math.pow(10, exp);
        mant = roundTo(mant, fracPh.length);
        if (mant >= Math.pow(10, intCount)) {
            exp += 1;
            mant = roundTo(x / Math.pow(10, exp), fracPh.length);
        }
        x = mant;
        if (e?.k === "exp") {
            const sign = exp < 0 ? "-" : e.sign ? "+" : "";
            expText = `E${sign}${pad(Math.abs(exp), Math.max(1, e.digits))}`;
        }
    }

    x = roundTo(x, fracPh.length);
    const [intRaw = "0", fracRaw = ""] = x.toFixed(fracPh.length).split(".");
    const negative = signed && value < 0 && (Number(intRaw) !== 0 || /[1-9]/.test(fracRaw));

    // Integer digits, right-aligned into the placeholders; extra digits go in front of the first.
    let digits = intRaw === "0" ? "" : intRaw;
    const intText: string[] = new Array<string>(intPh.length).fill("");
    for (let j = intPh.length - 1; j >= 0; j--) {
        const t = toks[intPh[j] ?? 0];
        const ph = t?.k === "ph" ? t.v : "#";
        if (digits.length) {
            intText[j] = digits.slice(-1);
            digits = digits.slice(0, -1);
        } else intText[j] = ph === "0" ? "0" : ph === "?" ? " " : "";
    }
    if (digits.length && intText.length) intText[0] = digits + (intText[0] ?? "");
    let intJoined = intText.join("");
    if (grouping) {
        const lead = /^\s*/.exec(intJoined)?.[0] ?? "";
        intJoined = lead + groupThousands(intJoined.slice(lead.length));
    }

    // Fraction digits: trailing zeros drop for "#" and become spaces for "?".
    const frac = fracRaw.split("");
    for (let j = fracPh.length - 1; j >= 0; j--) {
        const t = toks[fracPh[j] ?? 0];
        const ph = t?.k === "ph" ? t.v : "0";
        if (frac[j] !== "0" || ph === "0") break;
        frac[j] = ph === "?" ? " " : "";
    }

    let out = "";
    let intDone = false;
    toks.forEach((t, i) => {
        switch (t.k) {
            case "lit":
                out += t.v === "\u0000" ? numberToText(x) : t.v;
                break;
            case "ph":
                if (i < intEnd) {
                    if (!intDone) {
                        out += intJoined;
                        intDone = true;
                    }
                } else if (i < numEnd) out += frac[fracPh.indexOf(i)] ?? "";
                break;
            case "dot":
                out += ".";
                break;
            case "pct":
                out += "%";
                break;
            case "exp":
                out += expText;
                break;
            case "comma":
                if (i >= numEnd || firstPh < 0 || i < firstPh) out += ",";
                break;
            case "at":
            case "date":
                break;
        }
    });
    return negative ? "-" + out : out;
}

/** Formats a value with an Excel number format code, as TEXT does. */
export function formatValue(value: Scalar, code: string): string {
    if (value instanceof CellError) throw value;
    const sections = splitSections(code);
    if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
    if (typeof value === "string" || value === null) {
        const s = value ?? "";
        const textSection = sections[3] ?? sections.find((x) => x.includes("@"));
        if (textSection === undefined) return s;
        return lex(textSection)
            .toks.map((t) => (t.k === "at" ? s : t.k === "lit" ? t.v : ""))
            .join("");
    }
    let section = sections[0] ?? "";
    let signed = true;
    if (value < 0 && sections.length > 1) {
        section = sections[1] ?? "";
        signed = false;
    } else if (value === 0 && sections.length > 2) {
        section = sections[2] ?? "";
    }
    if (section.trim() === "" && sections.length > 1) return "";
    const { toks, isDate } = lex(section);
    if (isDate) return formatDate(value, toks);
    if (!toks.some((t) => t.k === "ph")) {
        if (toks.length === 0 || /^general$/i.test(section.trim())) return numberToText(value);
        return toks
            .map((t) =>
                t.k === "lit"
                    ? t.v === "\u0000"
                        ? numberToText(value)
                        : t.v
                    : t.k === "pct"
                      ? "%"
                      : "",
            )
            .join("");
    }
    return formatNumber(value, toks, signed);
}
