import { formatAddress, MAX_COLS, MAX_ROWS, parseAddress, quoteSheet } from "../address";
import { compareScalars, toBool, toText } from "../coerce";
import type { Context } from "../context";
import { hasWildcards, wildcardRegex } from "../criteria";
import {
    type Arg,
    asGrid,
    clipArea,
    type Grid2D,
    int,
    num,
    scalarOf,
    text,
    type TrimEnds,
    trimArea,
} from "../helpers";
import { tokenize } from "../parser";
import {
    type Area,
    ArrayValue,
    CellError,
    ERR,
    matrix,
    RefValue,
    type Scalar,
    type Value,
} from "../values";
import { def, type FnTable, MANY } from "./registry";

type Vec = (i: number) => Scalar;

const same = (v: Scalar, want: string) =>
    v !== null &&
    !(v instanceof CellError) &&
    toText(v).trim().toLowerCase() === want.toLowerCase();

/**
 * GETPIVOTDATA over a PivotTable report laid out in the sheet: a header row with the row fields'
 * names and "Sum of <field>" over the values, a row per item and a Grand Total row. With no
 * field and item pairs it gives the grand total.
 */
function getPivotData(field: string, at: Area, pairs: readonly string[], ctx: Context): Scalar {
    // Reading the formula's own cell would count as a circular reference.
    const self = (r: number, c: number) => at.sheet === ctx.sheet && r === ctx.row && c === ctx.col;
    const cell = (r: number, c: number) => (self(r, c) ? null : ctx.host.cell(at.sheet, r, c));
    const span = 12;
    // The report's own "Sum of" header wins over a cell that only names the field.
    for (const label of [`Sum of ${field}`, field])
        for (let r = Math.max(0, at.r1 - span); r <= at.r1 + span; r++) {
            for (let c = Math.max(0, at.c1 - span); c <= at.c1 + span; c++) {
                if (!same(cell(r, c), label)) continue;
                let left = c;
                while (left > 0 && cell(r, left - 1) !== null) left--;
                const rows: number[] = [];
                for (let n = r + 1; n < MAX_ROWS && cell(n, left) !== null; n++) rows.push(n);
                if (!pairs.length) {
                    const total = rows.find((n) => same(cell(n, left), "Grand Total"));
                    return total === undefined ? ERR.REF : cell(total, c);
                }
                const match = rows.find((n) => {
                    for (let i = 0; i < pairs.length; i += 2) {
                        let fc = -1;
                        for (let x = left; x < c; x++) if (same(cell(r, x), pairs[i] ?? "")) fc = x;
                        if (fc < 0 || !same(cell(n, fc), pairs[i + 1] ?? "")) return false;
                    }
                    return true;
                });
                return match === undefined ? ERR.REF : cell(match, c);
            }
        }
    return ERR.REF;
}

function equals(key: Scalar, wild: boolean): (v: Scalar) => boolean {
    if (wild && typeof key === "string" && hasWildcards(key)) {
        const re = wildcardRegex(key);
        return (v) => typeof v === "string" && re.test(v);
    }
    return (v) => !(v instanceof CellError) && v !== null && compareScalars(v, key) === 0;
}

function linear(get: Vec, n: number, test: (v: Scalar) => boolean, reverse = false): number {
    if (reverse) {
        for (let i = n - 1; i >= 0; i--) if (test(get(i))) return i;
    } else {
        for (let i = 0; i < n; i++) if (test(get(i))) return i;
    }
    return -1;
}

/** Excel's binary search: the last position whose value is at most (or, descending, at least) the key. */
function binary(get: Vec, n: number, key: Scalar, descending: boolean): number {
    let lo = 0;
    let hi = n - 1;
    let found = -1;
    while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const v = get(mid);
        if (v === null || v instanceof CellError) {
            hi = mid - 1;
            continue;
        }
        const cmp = compareScalars(v, key);
        if (descending ? cmp >= 0 : cmp <= 0) {
            found = mid;
            lo = mid + 1;
        } else hi = mid - 1;
    }
    return found;
}

/** The closest value: next smaller (dir -1) or next larger (dir 1), by a full scan. */
function nearest(get: Vec, n: number, key: Scalar, dir: number, reverse: boolean): number {
    let best = -1;
    let bestV: Scalar = null;
    for (let k = 0; k < n; k++) {
        const i = reverse ? n - 1 - k : k;
        const v = get(i);
        if (v === null || v instanceof CellError) continue;
        if (typeof v !== typeof key) continue;
        const cmp = compareScalars(v, key);
        if (cmp === 0) return i;
        if (dir < 0 ? cmp < 0 : cmp > 0) {
            if (
                best < 0 ||
                (dir < 0 ? compareScalars(v, bestV) > 0 : compareScalars(v, bestV) < 0)
            ) {
                best = i;
                bestV = v;
            }
        }
    }
    return best;
}

function vector(g: Grid2D): { get: Vec; n: number; vertical: boolean } {
    if (g.width === 1) return { get: (i) => g.get(i, 0), n: g.height, vertical: true };
    if (g.height === 1) return { get: (i) => g.get(0, i), n: g.width, vertical: false };
    throw ERR.VALUE;
}

function xfind(key: Scalar, get: Vec, n: number, mode: number, search: number): number {
    if (![0, -1, 1, 2].includes(mode) || ![1, -1, 2, -2].includes(search)) throw ERR.VALUE;
    if (search === 2 || search === -2) {
        const i = binary(get, n, key, search === -2);
        if (i >= 0 && compareScalars(get(i) ?? null, key) === 0) return i;
        if (mode === -1) return search === 2 ? i : i + 1 < n ? i + 1 : -1;
        if (mode === 1) return search === 2 ? (i + 1 < n ? i + 1 : -1) : i;
        return -1;
    }
    const reverse = search === -1;
    if (mode === 0 || mode === 2) return linear(get, n, equals(key, mode === 2), reverse);
    return nearest(get, n, key, mode, reverse);
}

/** Part of a reference or array: row `r` (or all rows if null) and column `c` (or all). */
function slice(v: Arg, ctx: Context, r: number | null, c: number | null): Value {
    if (v instanceof RefValue) {
        const a0 = v.single;
        if (!a0) throw ERR.REF;
        const a = clipArea(a0, ctx);
        const out: Area = {
            sheet: a.sheet,
            r1: r === null ? a.r1 : a.r1 + r,
            r2: r === null ? a.r2 : a.r1 + r,
            c1: c === null ? a.c1 : a.c1 + c,
            c2: c === null ? a.c2 : a.c1 + c,
        };
        return new RefValue([out]);
    }
    const g = asGrid(v, ctx);
    if (r !== null && c !== null) return g.get(r, c);
    if (r !== null) return matrix(1, g.width, (_i, j) => g.get(r, j));
    if (c !== null) return matrix(g.height, 1, (i) => g.get(i, c));
    return g instanceof ArrayValue ? g : matrix(g.height, g.width, (i, j) => g.get(i, j));
}

function tableLookup(horizontal: boolean) {
    return def(
        3,
        4,
        ([k, t, i, a], ctx) => {
            const key = scalarOf(k, ctx);
            if (key instanceof CellError) throw key;
            const g = asGrid(t, ctx);
            const idx = int(i, ctx);
            const size = horizontal ? g.height : g.width;
            if (idx < 1) throw ERR.VALUE;
            if (idx > size) throw ERR.REF;
            const approx = a === undefined ? true : toBool(scalarOf(a, ctx));
            const n = horizontal ? g.width : g.height;
            const get: Vec = horizontal ? (j) => g.get(0, j) : (j) => g.get(j, 0);
            const at = approx ? binary(get, n, key, false) : linear(get, n, equals(key, true));
            if (at < 0) throw ERR.NA;
            return horizontal ? g.get(idx - 1, at) : g.get(at, idx - 1);
        },
        "srss",
    );
}

/** Resolves INDIRECT's text in A1 style: a reference, a range, a defined name or a table. */
function indirect(ref: string, ctx: Context): Value {
    let toks;
    try {
        toks = tokenize(ref.trim());
    } catch {
        throw ERR.REF;
    }
    const t = toks[0];
    if (toks.length !== 1 || !t) throw ERR.REF;
    if (t.type === "name") {
        const sheet = t.sheet === undefined ? ctx.sheet : ctx.host.sheetId(t.sheet);
        const name = t.text.slice(t.text.lastIndexOf("!") + 1);
        const v = sheet === undefined ? undefined : ctx.nameValue(name, sheet);
        if (v instanceof RefValue) return v;
        throw ERR.REF;
    }
    if (t.type === "struct") {
        const b = t.text.indexOf("[");
        const table = b > 0 ? t.text.slice(0, b) : null;
        const v = ctx.host.structured(table, t.text.slice(b), ctx.sheet, ctx.row, ctx.col);
        if (v instanceof RefValue) return v;
        throw ERR.REF;
    }
    if (t.type !== "ref" || !t.ref || t.spill) throw ERR.REF;
    const spec = t.ref;
    const sheet = spec.sheet === null ? ctx.sheet : ctx.host.sheetId(spec.sheet);
    if (sheet === undefined || spec.sheetTo !== null) throw ERR.REF;
    return new RefValue([{ sheet, r1: spec.r1, c1: spec.c1, r2: spec.r2, c2: spec.c2 }]);
}

const R1C1_PART = /^(?:R(\[-?\d+\]|\d+)?)?(?:C(\[-?\d+\]|\d+)?)?$/i;

/**
 * Resolves INDIRECT's text in R1C1 style: `R2C1`, `R[-1]C`, `R1C1:R3C2`, whole rows such as `R2`
 * and whole columns such as `C3`, with an optional sheet. Brackets are relative to the formula.
 */
function indirectR1C1(ref: string, ctx: Context): Value {
    let body = ref.trim();
    let sheet = ctx.sheet;
    const bang = body.lastIndexOf("!");
    if (bang >= 0) {
        let name = body.slice(0, bang);
        if (/^'.*'$/.test(name)) name = name.slice(1, -1).replace(/''/g, "'");
        const id = ctx.host.sheetId(name);
        if (id === undefined) throw ERR.REF;
        sheet = id;
        body = body.slice(bang + 1);
    }
    const parts = body.split(":");
    if (parts.length > 2 || !body) throw ERR.REF;
    const read = (part: string) => {
        const m = R1C1_PART.exec(part);
        if (!m || !/^[RC]/i.test(part)) throw ERR.REF;
        const hasR = /^R/i.test(part);
        const hasC = /C/i.test(part);
        const at = (spec: string | undefined, base: number, max: number): number | null => {
            if (spec === undefined) return null;
            const n = spec.startsWith("[") ? base + Number(spec.slice(1, -1)) : Number(spec) - 1;
            if (n < 0 || n >= max) throw ERR.REF;
            return n;
        };
        return {
            r: hasR ? (at(m[1], ctx.row, MAX_ROWS) ?? ctx.row) : null,
            c: hasC ? (at(m[2], ctx.col, MAX_COLS) ?? ctx.col) : null,
        };
    };
    const a = read(parts[0] ?? "");
    const b = parts[1] === undefined ? a : read(parts[1]);
    // "R2" alone is a whole row and "C3" a whole column; "R" alone is the formula's row.
    const r1 = a.r ?? 0;
    const r2 = b.r ?? MAX_ROWS - 1;
    const c1 = a.c ?? 0;
    const c2 = b.c ?? MAX_COLS - 1;
    if ((a.r === null) !== (b.r === null) || (a.c === null) !== (b.c === null)) throw ERR.REF;
    return new RefValue([
        {
            sheet,
            r1: Math.min(r1, r2),
            c1: Math.min(c1, c2),
            r2: Math.max(r1, r2),
            c2: Math.max(c1, c2),
        },
    ]);
}

export const LOOKUP_FNS: FnTable = {
    // The cell shows the friendly name, or the address when there is none; the grid follows it.
    TRIMRANGE: def(
        1,
        3,
        ([range, rows, cols], ctx) => {
            if (!(range instanceof RefValue)) throw ERR.VALUE;
            const a = range.single;
            if (!a) throw ERR.VALUE;
            const ends = (v: Arg | undefined): TrimEnds => {
                const n = int(v, ctx, 3);
                const out = (["none", "start", "end", "both"] as const)[n];
                if (!out) throw ERR.VALUE;
                return out;
            };
            ctx.host.markVolatile();
            return new RefValue([trimArea(a, ends(rows), ends(cols), ctx)]);
        },
        "rss",
    ),
    HYPERLINK: def(1, 2, ([link, name], ctx) =>
        name === undefined ? text(link, ctx) : (scalarOf(name, ctx) ?? 0),
    ),
    VLOOKUP: tableLookup(false),
    HLOOKUP: tableLookup(true),
    MATCH: def(
        2,
        3,
        ([k, r, t], ctx) => {
            const key = scalarOf(k, ctx);
            if (key instanceof CellError) throw key;
            const { get, n } = vector(asGrid(r, ctx));
            const type = num(t, ctx, 1);
            const at =
                type === 0 ? linear(get, n, equals(key, true)) : binary(get, n, key, type < 0);
            if (at < 0) throw ERR.NA;
            return at + 1;
        },
        "srs",
    ),
    XMATCH: def(
        2,
        4,
        ([k, r, m, s], ctx) => {
            const key = scalarOf(k, ctx);
            if (key instanceof CellError) throw key;
            const { get, n } = vector(asGrid(r, ctx));
            const at = xfind(key, get, n, int(m, ctx, 0), int(s, ctx, 1));
            if (at < 0) throw ERR.NA;
            return at + 1;
        },
        "srss",
    ),
    XLOOKUP: def(
        3,
        6,
        ([k, look, ret, nf, m, s], ctx) => {
            const key = scalarOf(k, ctx);
            if (key instanceof CellError) throw key;
            const lg = asGrid(look, ctx);
            const { get, n, vertical } = vector(lg);
            const rg = asGrid(ret, ctx);
            if ((vertical ? rg.height : rg.width) !== n) throw ERR.VALUE;
            const at = xfind(key, get, n, int(m, ctx, 0), int(s, ctx, 1));
            if (at < 0) {
                if (nf !== undefined) return nf;
                throw ERR.NA;
            }
            if (vertical)
                return rg.width === 1 ? slice(ret, ctx, at, 0) : slice(ret, ctx, at, null);
            return rg.height === 1 ? slice(ret, ctx, 0, at) : slice(ret, ctx, null, at);
        },
        "srrrss",
    ),
    LOOKUP: def(
        2,
        3,
        ([k, look, res], ctx) => {
            const key = scalarOf(k, ctx);
            if (key instanceof CellError) throw key;
            const lg = asGrid(look, ctx);
            const byRows = lg.height >= lg.width;
            const n = byRows ? lg.height : lg.width;
            const get: Vec = byRows ? (i) => lg.get(i, 0) : (i) => lg.get(0, i);
            const at = binary(get, n, key, false);
            if (at < 0) throw ERR.NA;
            if (res === undefined)
                return byRows ? lg.get(at, lg.width - 1) : lg.get(lg.height - 1, at);
            const rv = vector(asGrid(res, ctx));
            return rv.get(at);
        },
        "srr",
    ),
    INDEX: def(
        2,
        4,
        ([ref, r, c, n], ctx) => {
            let arr = ref;
            if (arr instanceof RefValue && (arr.areas.length > 1 || n !== undefined)) {
                const area = arr.areas[int(n, ctx, 1) - 1];
                if (!area) throw ERR.REF;
                arr = new RefValue([area]);
            }
            const g = asGrid(arr, ctx);
            let row = int(r, ctx, 0);
            let col = c === undefined ? null : int(c, ctx, 0);
            if (row < 0 || (col !== null && col < 0)) throw ERR.VALUE;
            if (col === null) {
                if (g.height === 1 && g.width > 1) {
                    col = row;
                    row = 1;
                } else col = g.width === 1 ? 1 : 0;
            }
            if (row > g.height || col > g.width) throw ERR.REF;
            return slice(arr, ctx, row === 0 ? null : row - 1, col === 0 ? null : col - 1);
        },
        "rsss",
    ),
    ROW: def(
        0,
        1,
        ([ref], ctx) => {
            if (ref === undefined) return ctx.row + 1;
            if (!(ref instanceof RefValue)) throw ERR.VALUE;
            const a = ref.single;
            if (!a) throw ERR.REF;
            if (a.r1 === a.r2) return a.r1 + 1;
            const c = clipArea(a, ctx);
            return matrix(c.r2 - c.r1 + 1, 1, (i) => c.r1 + i + 1);
        },
        "r",
    ),
    COLUMN: def(
        0,
        1,
        ([ref], ctx) => {
            if (ref === undefined) return ctx.col + 1;
            if (!(ref instanceof RefValue)) throw ERR.VALUE;
            const a = ref.single;
            if (!a) throw ERR.REF;
            if (a.c1 === a.c2) return a.c1 + 1;
            const c = clipArea(a, ctx);
            return matrix(1, c.c2 - c.c1 + 1, (_i, j) => c.c1 + j + 1);
        },
        "r",
    ),
    AREAS: def(
        1,
        1,
        ([v]) => {
            if (!(v instanceof RefValue)) throw ERR.VALUE;
            return v.areas.length;
        },
        "r",
    ),
    ROWS: def(
        1,
        1,
        ([v], ctx) => {
            if (v instanceof RefValue && v.single) return v.single.r2 - v.single.r1 + 1;
            return asGrid(v, ctx).height;
        },
        "r",
    ),
    COLUMNS: def(
        1,
        1,
        ([v], ctx) => {
            if (v instanceof RefValue && v.single) return v.single.c2 - v.single.c1 + 1;
            return asGrid(v, ctx).width;
        },
        "r",
    ),
    OFFSET: def(
        3,
        5,
        ([ref, r, c, h, w], ctx) => {
            ctx.host.markVolatile();
            if (!(ref instanceof RefValue) || !ref.single) throw ERR.VALUE;
            const a = ref.single;
            const height = h === undefined ? a.r2 - a.r1 + 1 : int(h, ctx);
            const width = w === undefined ? a.c2 - a.c1 + 1 : int(w, ctx);
            if (height === 0 || width === 0) throw ERR.REF;
            const r1 = a.r1 + int(r, ctx);
            const c1 = a.c1 + int(c, ctx);
            const r2 = r1 + height - (height > 0 ? 1 : -1);
            const c2 = c1 + width - (width > 0 ? 1 : -1);
            if (Math.min(r1, r2) < 0 || Math.min(c1, c2) < 0) throw ERR.REF;
            return new RefValue([
                {
                    sheet: a.sheet,
                    r1: Math.min(r1, r2),
                    c1: Math.min(c1, c2),
                    r2: Math.max(r1, r2),
                    c2: Math.max(c1, c2),
                },
            ]);
        },
        "rssss",
    ),
    GETPIVOTDATA: def(
        2,
        MANY,
        ([field, table, ...pairs], ctx) => {
            // It reads the report's cells by position, so it can't track them as precedents.
            ctx.host.markVolatile();
            if (!(table instanceof RefValue) || !table.single) throw ERR.REF;
            if (pairs.length % 2) throw ERR.REF;
            const wanted = pairs.map((p) => toText(scalarOf(p, ctx)));
            return getPivotData(text(field, ctx), table.single, wanted, ctx);
        },
        "srs",
    ),
    INDIRECT: def(1, 2, ([ref, a1], ctx) => {
        ctx.host.markVolatile();
        if (a1 !== undefined && !toBool(scalarOf(a1, ctx)))
            return indirectR1C1(text(ref, ctx), ctx);
        return indirect(text(ref, ctx), ctx);
    }),
    ADDRESS: def(2, 5, ([r, c, absNum, a1, sheet], ctx) => {
        const row = int(r, ctx);
        const col = int(c, ctx);
        if (row < 1 || col < 1) throw ERR.VALUE;
        const mode = int(absNum, ctx, 1);
        if (a1 !== undefined && !toBool(scalarOf(a1, ctx))) {
            const rr = mode === 1 || mode === 2 ? `R${row}` : `R[${row}]`;
            const cc = mode === 1 || mode === 3 ? `C${col}` : `C[${col}]`;
            return rr + cc;
        }
        const addr = formatAddress(row - 1, col - 1);
        const p = parseAddress(addr);
        if (!p) throw ERR.VALUE;
        const letters = addr.replace(/\d+$/, "");
        const digits = String(row);
        const body =
            mode === 1
                ? `$${letters}$${digits}`
                : mode === 2
                  ? `${letters}$${digits}`
                  : mode === 3
                    ? `$${letters}${digits}`
                    : `${letters}${digits}`;
        return sheet === undefined ? body : `${quoteSheet(toText(scalarOf(sheet, ctx)))}!${body}`;
    }),
};
