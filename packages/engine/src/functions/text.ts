import { parseNumberText, toBool, toText } from "../coerce";
import type { Context } from "../context";
import { wildcardRegex } from "../criteria";
import { formatValue } from "../format";
import { type Arg, eachValue, flatten, int, num, scalarOf, text } from "../helpers";
import { ArrayValue, CellError, ERR, type Scalar } from "../values";
import { roundHalfAway } from "./math";
import { def, type FnTable, MANY } from "./registry";

function delimiters(v: Arg, ctx: Context): string[] {
    const out: string[] = [];
    eachValue(v, ctx, (s) => {
        if (s instanceof CellError) throw s;
        out.push(toText(s));
    });
    return out;
}

/** Start and end of each delimiter match, left to right. */
function matches(s: string, delims: string[], ignoreCase: boolean): [number, number][] {
    const hay = ignoreCase ? s.toLowerCase() : s;
    const ds = delims.map((d) => (ignoreCase ? d.toLowerCase() : d));
    const out: [number, number][] = [];
    let i = 0;
    while (i <= hay.length) {
        let best: [number, number] | null = null;
        for (const d of ds) {
            const at = hay.indexOf(d, i);
            if (
                at >= 0 &&
                (!best || at < best[0] || (at === best[0] && d.length > best[1] - best[0]))
            ) {
                best = [at, at + d.length];
            }
        }
        if (!best) break;
        out.push(best);
        i = best[1] > best[0] ? best[1] : best[1] + 1;
    }
    return out;
}

function beforeAfter(after: boolean) {
    return def(
        2,
        6,
        ([t, d, inst, mode, end, notFound], ctx) => {
            const s = text(t, ctx);
            const ds = delimiters(d, ctx);
            const n = int(inst, ctx, 1);
            if (n === 0 || Math.abs(n) > s.length + 1) throw ERR.VALUE;
            const ms = matches(s, ds, num(mode, ctx, 0) !== 0);
            if (num(end, ctx, 0) !== 0) {
                if (n > 0) ms.push([s.length, s.length]);
                else ms.unshift([0, 0]);
            }
            const m = n > 0 ? ms[n - 1] : ms[ms.length + n];
            if (!m) {
                if (notFound !== undefined) return scalarOf(notFound, ctx);
                throw ERR.NA;
            }
            return after ? s.slice(m[1]) : s.slice(0, m[0]);
        },
        "srsssr",
    );
}

function regex(pattern: string, caseInsensitive: boolean, global: boolean): RegExp {
    try {
        return new RegExp(pattern, (global ? "g" : "") + (caseInsensitive ? "i" : "") + "u");
    } catch {
        throw ERR.VALUE;
    }
}

function proper(s: string): string {
    return s
        .toLowerCase()
        .replace(/(^|[^\p{L}])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
}

export const TEXT_FNS: FnTable = {
    LEN: def(1, 1, ([s], ctx) => text(s, ctx).length),
    LEFT: def(1, 2, ([s, n], ctx) => {
        const k = int(n, ctx, 1);
        if (k < 0) throw ERR.VALUE;
        return text(s, ctx).slice(0, k);
    }),
    RIGHT: def(1, 2, ([s, n], ctx) => {
        const k = int(n, ctx, 1);
        if (k < 0) throw ERR.VALUE;
        const t = text(s, ctx);
        return k === 0 ? "" : t.slice(Math.max(0, t.length - k));
    }),
    MID: def(3, 3, ([s, a, n], ctx) => {
        const start = int(a, ctx);
        const k = int(n, ctx);
        if (start < 1 || k < 0) throw ERR.VALUE;
        return text(s, ctx).slice(start - 1, start - 1 + k);
    }),
    FIND: def(2, 3, ([needle, hay, st], ctx) => {
        const s = text(hay, ctx);
        const start = int(st, ctx, 1);
        if (start < 1 || start > s.length + 1) throw ERR.VALUE;
        const i = s.indexOf(text(needle, ctx), start - 1);
        if (i < 0) throw ERR.VALUE;
        return i + 1;
    }),
    SEARCH: def(2, 3, ([needle, hay, st], ctx) => {
        const s = text(hay, ctx);
        const start = int(st, ctx, 1);
        if (start < 1 || start > s.length + 1) throw ERR.VALUE;
        const re = wildcardRegex(text(needle, ctx), false);
        const m = re.exec(s.slice(start - 1));
        if (!m) throw ERR.VALUE;
        return m.index + start;
    }),
    UPPER: def(1, 1, ([s], ctx) => text(s, ctx).toUpperCase()),
    LOWER: def(1, 1, ([s], ctx) => text(s, ctx).toLowerCase()),
    PROPER: def(1, 1, ([s], ctx) => proper(text(s, ctx))),
    TRIM: def(1, 1, ([s], ctx) => text(s, ctx).replace(/ +/g, " ").replace(/^ | $/g, "")),
    CLEAN: def(1, 1, ([s], ctx) =>
        Array.from(text(s, ctx), (ch) => (ch.charCodeAt(0) > 31 ? ch : "")).join(""),
    ),
    CONCAT: def(
        1,
        MANY,
        (a, ctx) =>
            a
                .flatMap((x) => flatten(x, ctx))
                .map(toText)
                .join(""),
        "r",
    ),
    CONCATENATE: def(1, MANY, (a, ctx) => a.map((x) => text(x, ctx, "")).join("")),
    TEXTJOIN: def(
        3,
        MANY,
        ([d, ign, ...rest], ctx) => {
            const ds = delimiters(d, ctx);
            const skip = toBool(scalarOf(ign, ctx));
            const parts = rest
                .flatMap((x) => flatten(x, ctx))
                .filter((x) => !(skip && (x === null || x === "")));
            let out = "";
            parts.forEach((p, i) => {
                if (i > 0) out += ds.length ? (ds[(i - 1) % ds.length] ?? "") : "";
                out += toText(p);
            });
            return out;
        },
        "rsr",
    ),
    TEXT: def(2, 2, ([v, f], ctx) => {
        const value = scalarOf(v, ctx);
        const code = text(f, ctx);
        const n = typeof value === "string" ? parseNumberText(value) : null;
        return formatValue(n ?? value, code);
    }),
    SUBSTITUTE: def(3, 4, ([s, a, b, inst], ctx) => {
        const t = text(s, ctx);
        const from = text(a, ctx);
        const to = text(b, ctx);
        if (from === "") return t;
        if (inst === undefined) return t.split(from).join(to);
        const n = int(inst, ctx);
        if (n < 1) throw ERR.VALUE;
        let at = -1;
        for (let i = 0; i < n; i++) {
            at = t.indexOf(from, at + 1);
            if (at < 0) return t;
        }
        return t.slice(0, at) + to + t.slice(at + from.length);
    }),
    REPLACE: def(4, 4, ([s, a, n, r], ctx) => {
        const t = text(s, ctx);
        const start = int(a, ctx);
        const k = int(n, ctx);
        if (start < 1 || k < 0) throw ERR.VALUE;
        return t.slice(0, start - 1) + text(r, ctx) + t.slice(start - 1 + k);
    }),
    TEXTBEFORE: beforeAfter(false),
    TEXTAFTER: beforeAfter(true),
    TEXTSPLIT: def(
        2,
        6,
        ([t, cd, rd, ign, mode, padWith], ctx) => {
            const s = text(t, ctx);
            const ignoreCase = num(mode, ctx, 0) !== 0;
            const skip = ign !== undefined && toBool(scalarOf(ign, ctx));
            const cols = cd === undefined ? [] : delimiters(cd, ctx).filter((x) => x !== "");
            const rows = rd === undefined ? [] : delimiters(rd, ctx).filter((x) => x !== "");
            if (!cols.length && !rows.length) throw ERR.VALUE;
            const split = (x: string, ds: string[]) => {
                if (!ds.length) return [x];
                const parts: string[] = [];
                let from = 0;
                for (const [a, b] of matches(x, ds, ignoreCase)) {
                    parts.push(x.slice(from, a));
                    from = b;
                }
                parts.push(x.slice(from));
                return skip ? parts.filter((p) => p !== "") : parts;
            };
            const grid = split(s, rows).map((r) => split(r, cols));
            const width = Math.max(1, ...grid.map((r) => r.length));
            const pad = padWith === undefined ? ERR.NA : scalarOf(padWith, ctx);
            return new ArrayValue(
                grid.map((r) => Array.from({ length: width }, (_x, i): Scalar => r[i] ?? pad)),
            );
        },
        "srrssr",
    ),
    VALUE: def(1, 1, ([v], ctx) => {
        const s = scalarOf(v, ctx);
        if (typeof s === "number") return s;
        if (s === null) return 0;
        if (typeof s === "boolean") throw ERR.VALUE;
        if (s instanceof CellError) throw s;
        const n = parseNumberText(s);
        if (n === null) throw ERR.VALUE;
        return n;
    }),
    NUMBERVALUE: def(1, 3, ([v, dec, grp], ctx) => {
        const d = text(dec, ctx, ".").charAt(0) || ".";
        const g = text(grp, ctx, ",").charAt(0) || ",";
        let s = text(v, ctx).replace(/\s/g, "");
        if (s === "") return 0;
        let pct = 0;
        while (s.endsWith("%")) {
            pct++;
            s = s.slice(0, -1);
        }
        const di = s.indexOf(d);
        const intPart = (di < 0 ? s : s.slice(0, di)).split(g).join("");
        const frac = di < 0 ? "" : s.slice(di + 1);
        if (frac.includes(g) || frac.includes(d)) throw ERR.VALUE;
        const n = Number(`${intPart}.${frac}`.replace(/\.$/, ""));
        if (Number.isNaN(n) || !/\d/.test(s)) throw ERR.VALUE;
        return n / Math.pow(100, pct);
    }),
    REPT: def(2, 2, ([s, n], ctx) => {
        const k = int(n, ctx);
        if (k < 0) throw ERR.VALUE;
        const out = text(s, ctx).repeat(k);
        if (out.length > 32767) throw ERR.VALUE;
        return out;
    }),
    EXACT: def(2, 2, ([a, b], ctx) => text(a, ctx) === text(b, ctx)),
    CHAR: def(1, 1, ([n], ctx) => {
        const k = int(n, ctx);
        if (k < 1 || k > 255) throw ERR.VALUE;
        return String.fromCharCode(k);
    }),
    CODE: def(1, 1, ([s], ctx) => {
        const t = text(s, ctx);
        if (t === "") throw ERR.VALUE;
        return t.charCodeAt(0);
    }),
    UNICHAR: def(1, 1, ([n], ctx) => {
        const k = int(n, ctx);
        if (k < 1 || k > 0x10ffff) throw ERR.VALUE;
        return String.fromCodePoint(k);
    }),
    UNICODE: def(1, 1, ([s], ctx) => {
        const t = text(s, ctx);
        const cp = t.codePointAt(0);
        if (cp === undefined) throw ERR.VALUE;
        return cp;
    }),
    FIXED: def(1, 3, ([v, d, nc], ctx) => {
        const places = int(d, ctx, 2);
        const n = roundHalfAway(num(v, ctx), places);
        const s = Math.abs(n).toFixed(Math.max(0, places));
        const [i = "0", f] = s.split(".");
        const noCommas = nc !== undefined && toBool(scalarOf(nc, ctx));
        const body = (noCommas ? i : i.replace(/\B(?=(\d{3})+(?!\d))/g, ",")) + (f ? "." + f : "");
        return n < 0 ? "-" + body : body;
    }),
    T: def(1, 1, ([v]) => (typeof v === "string" ? v : ""), "e"),
    REGEXTEST: def(2, 3, ([t, p, c], ctx) =>
        regex(text(p, ctx), num(c, ctx, 0) !== 0, false).test(text(t, ctx)),
    ),
    REGEXEXTRACT: def(2, 4, ([t, p, m, c], ctx) => {
        const s = text(t, ctx);
        const mode = int(m, ctx, 0);
        const ci = num(c, ctx, 0) !== 0;
        if (mode === 1) {
            const all = [...s.matchAll(regex(text(p, ctx), ci, true))].map((x) => x[0]);
            if (!all.length) throw ERR.NA;
            return new ArrayValue(all.map((x) => [x]));
        }
        const r = regex(text(p, ctx), ci, false).exec(s);
        if (!r) throw ERR.NA;
        if (mode === 0) return r[0];
        if (mode === 2) {
            const groups = r.slice(1).map((g: string | undefined): Scalar => g ?? "");
            if (!groups.length) throw ERR.NA;
            return new ArrayValue([groups]);
        }
        throw ERR.VALUE;
    }),
    REGEXREPLACE: def(3, 5, ([t, p, r, o, c], ctx) => {
        const s = text(t, ctx);
        const occ = int(o, ctx, 0);
        const rep = text(r, ctx);
        const re = regex(text(p, ctx), num(c, ctx, 0) !== 0, true);
        if (occ === 0) return s.replace(re, rep);
        const all = [...s.matchAll(re)];
        const target = occ > 0 ? all[occ - 1] : all[all.length + occ];
        if (!target) return s;
        const one = regex(text(p, ctx), num(c, ctx, 0) !== 0, false);
        const at = target.index;
        return s.slice(0, at) + target[0].replace(one, rep) + s.slice(at + target[0].length);
    }),
    DOLLAR: def(1, 2, ([v, d], ctx) => {
        const places = int(d, ctx, 2);
        const n = roundHalfAway(num(v, ctx), places);
        const body = formatValue(Math.abs(n), places > 0 ? `#,##0.${"0".repeat(places)}` : "#,##0");
        return n < 0 ? `($${body})` : `$${body}`;
    }),
};
