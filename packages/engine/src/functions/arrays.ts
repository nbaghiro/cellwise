import { compareScalars, toBool, toNumber } from "../coerce";
import type { Context } from "../context";
import { type Arg, int, num, scalarOf, toArray } from "../helpers";
import {
    ArrayValue,
    CellError,
    ERR,
    LambdaValue,
    matrix,
    type Scalar,
    type Value,
} from "../values";
import { def, type FnTable, MANY, takingLambda } from "./registry";

const MAX_CELLS = 1048576 * 16;

export function make(rows: Scalar[][]): ArrayValue {
    if (!rows.length || !rows[0]?.length) throw ERR.CALC;
    return new ArrayValue(rows);
}

export function transpose(a: ArrayValue): ArrayValue {
    return matrix(a.width, a.height, (r, c) => a.get(c, r));
}

const rowKey = (row: Scalar[]) =>
    row
        .map((v) =>
            typeof v === "string"
                ? `s${v.toLowerCase()}`
                : v instanceof CellError
                  ? `e${v.code}`
                  : `${typeof v}${String(v)}`,
        )
        .join("\u0001");

function sortRows(
    rows: Scalar[][],
    keys: { col: (row: number) => Scalar; order: number }[],
): Scalar[][] {
    const idx = rows.map((_r, i) => i);
    idx.sort((a, b) => {
        for (const k of keys) {
            const x = k.col(a);
            const y = k.col(b);
            const cmp = sortCompare(x, y);
            if (cmp !== 0) return cmp * k.order;
        }
        return a - b;
    });
    return idx.map((i) => rows[i] ?? []);
}

/** Sorting puts errors after values and blanks last, whatever the order. */
export function sortCompare(x: Scalar, y: Scalar): number {
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    if (x instanceof CellError || y instanceof CellError) {
        if (x instanceof CellError && y instanceof CellError) return 0;
        return x instanceof CellError ? 1 : -1;
    }
    return compareScalars(x, y);
}

function takeDrop(take: boolean) {
    return def(
        2,
        3,
        ([a, r, c], ctx) => {
            const arr = toArray(a, ctx);
            let rows = arr.rows;
            const pick = (len: number, n: number): [number, number] => {
                if (take) return n >= 0 ? [0, Math.min(n, len)] : [Math.max(0, len + n), len];
                return n >= 0 ? [Math.min(n, len), len] : [0, Math.max(0, len + n)];
            };
            if (r !== undefined) {
                const [s, e] = pick(arr.height, int(r, ctx));
                rows = rows.slice(s, e);
            }
            if (c !== undefined) {
                const [s, e] = pick(arr.width, int(c, ctx));
                rows = rows.map((row) => row.slice(s, e));
            }
            return make(rows);
        },
        "rss",
    );
}

function choose(byCols: boolean) {
    return def(
        2,
        MANY,
        ([a, ...picks], ctx) => {
            const arr = byCols ? transpose(toArray(a, ctx)) : toArray(a, ctx);
            const out: Scalar[][] = [];
            for (const p of picks) {
                for (const v of toArray(p, ctx).rows.flat()) {
                    const i = Math.trunc(toNumber(v));
                    const at = i < 0 ? arr.height + i : i - 1;
                    const row = arr.rows[at];
                    if (i === 0 || !row) throw ERR.VALUE;
                    out.push(row);
                }
            }
            const res = make(out);
            return byCols ? transpose(res) : res;
        },
        "rr",
    );
}

function toVector(column: boolean) {
    return def(
        1,
        3,
        ([a, ign, scan], ctx) => {
            const arr = toArray(a, ctx);
            const mode = int(ign, ctx, 0);
            const byCol = scan !== undefined && toBool(scalarOf(scan, ctx));
            const src = byCol ? transpose(arr) : arr;
            const vals = src.rows.flat().filter((v) => {
                if ((mode === 1 || mode === 3) && v === null) return false;
                if ((mode === 2 || mode === 3) && v instanceof CellError) return false;
                return true;
            });
            return make(column ? vals.map((v) => [v]) : [vals]);
        },
        "rss",
    );
}

function wrap(rowsFirst: boolean) {
    return def(
        2,
        3,
        ([a, n, p], ctx) => {
            const arr = toArray(a, ctx);
            if (arr.height > 1 && arr.width > 1) throw ERR.VALUE;
            const vals = arr.rows.flat();
            const k = int(n, ctx);
            if (k < 1) throw ERR.NUM;
            const pad = p === undefined ? ERR.NA : scalarOf(p, ctx);
            const lines: Scalar[][] = [];
            for (let i = 0; i < vals.length; i += k) {
                const line = vals.slice(i, i + k);
                while (line.length < k) line.push(pad);
                lines.push(line);
            }
            const res = make(lines);
            return rowsFirst ? res : transpose(res);
        },
        "rss",
    );
}

function stack(vertical: boolean) {
    return def(
        1,
        MANY,
        (args, ctx) => {
            const arrays = args.map((a) => toArray(a, ctx));
            const parts = vertical ? arrays : arrays.map(transpose);
            const width = Math.max(...parts.map((a) => a.width));
            const rows = parts.flatMap((a) =>
                a.rows.map((row) => [
                    ...row,
                    ...new Array<Scalar>(width - row.length).fill(ERR.NA),
                ]),
            );
            const res = make(rows);
            return vertical ? res : transpose(res);
        },
        "r",
    );
}

export function lambdaArg(v: Arg): LambdaValue {
    if (v instanceof CellError) throw v;
    if (!(v instanceof LambdaValue)) throw ERR.VALUE;
    return v;
}

/** A lambda's result as a single value, for MAP, BYROW and the other helpers. */
export function single(v: Value, ctx: Context): Scalar {
    if (v instanceof ArrayValue && (v.height > 1 || v.width > 1)) throw ERR.CALC;
    return scalarOf(v, ctx);
}

export const ARRAY_FNS: FnTable = {
    SEQUENCE: def(1, 4, ([r, c, s, st], ctx) => {
        const rows = int(r, ctx);
        const cols = int(c, ctx, 1);
        const start = num(s, ctx, 1);
        const step = num(st, ctx, 1);
        if (rows < 1 || cols < 1) throw ERR.CALC;
        if (rows * cols > MAX_CELLS) throw ERR.NUM;
        return matrix(rows, cols, (i, j) => start + (i * cols + j) * step);
    }),
    RANDARRAY: def(
        0,
        5,
        ([r, c, lo, hi, whole], ctx) => {
            const rows = int(r, ctx, 1);
            const cols = int(c, ctx, 1);
            const min = num(lo, ctx, 0);
            const max = num(hi, ctx, 1);
            const integer = whole !== undefined && toBool(scalarOf(whole, ctx));
            if (rows < 1 || cols < 1) throw ERR.CALC;
            if (min > max) throw ERR.VALUE;
            return matrix(rows, cols, () => {
                const x = ctx.host.random();
                if (!integer) return min + x * (max - min);
                const a = Math.ceil(min);
                return a + Math.floor(x * (Math.floor(max) - a + 1));
            });
        },
        "s",
        true,
    ),
    TRANSPOSE: def(1, 1, ([a], ctx) => transpose(toArray(a, ctx)), "r"),
    FILTER: def(
        2,
        3,
        ([a, inc, empty], ctx) => {
            const arr = toArray(a, ctx);
            const keep = toArray(inc, ctx);
            const flags = (vals: Scalar[]) =>
                vals.map((v) => {
                    if (v instanceof CellError) throw v;
                    return toBool(v);
                });
            let rows: Scalar[][];
            if (keep.width === 1 && keep.height === arr.height) {
                const f = flags(keep.rows.map((row) => row[0] ?? null));
                rows = arr.rows.filter((_row, i) => f[i]);
            } else if (keep.height === 1 && keep.width === arr.width) {
                const f = flags(keep.rows[0] ?? []);
                rows = arr.rows.map((row) => row.filter((_v, j) => f[j]));
                if (!rows[0]?.length) rows = [];
            } else throw ERR.VALUE;
            if (!rows.length) {
                if (empty !== undefined) return empty;
                throw ERR.CALC;
            }
            return new ArrayValue(rows);
        },
        "rrr",
    ),
    SORT: def(
        1,
        4,
        ([a, idx, ord, byCol], ctx) => {
            const cols = byCol !== undefined && toBool(scalarOf(byCol, ctx));
            const arr = cols ? transpose(toArray(a, ctx)) : toArray(a, ctx);
            const indices =
                idx === undefined
                    ? [1]
                    : toArray(idx, ctx)
                          .rows.flat()
                          .map((v) => Math.trunc(toNumber(v)));
            const orders =
                ord === undefined
                    ? [1]
                    : toArray(ord, ctx)
                          .rows.flat()
                          .map((v) => toNumber(v));
            const keys = indices.map((k, i) => {
                if (k < 1 || k > arr.width) throw ERR.VALUE;
                const o = orders[i] ?? orders[0] ?? 1;
                if (o !== 1 && o !== -1) throw ERR.VALUE;
                return { col: (r: number) => arr.get(r, k - 1), order: o };
            });
            const res = make(sortRows(arr.rows, keys));
            return cols ? transpose(res) : res;
        },
        "rrrs",
    ),
    SORTBY: def(
        2,
        MANY,
        ([a, ...rest], ctx) => {
            const arr = toArray(a, ctx);
            const keys: { col: (r: number) => Scalar; order: number }[] = [];
            let byCols = false;
            for (let i = 0; i < rest.length; i += 2) {
                const by = toArray(rest[i], ctx);
                const o = rest[i + 1] === undefined ? 1 : num(rest[i + 1], ctx);
                if (o !== 1 && o !== -1) throw ERR.VALUE;
                if (by.width === 1 && by.height === arr.height) {
                    keys.push({ col: (r) => by.get(r, 0), order: o });
                } else if (by.height === 1 && by.width === arr.width) {
                    byCols = true;
                    keys.push({ col: (c) => by.get(0, c), order: o });
                } else throw ERR.VALUE;
            }
            if (byCols) return transpose(make(sortRows(transpose(arr).rows, keys)));
            return make(sortRows(arr.rows, keys));
        },
        "rr",
    ),
    UNIQUE: def(
        1,
        3,
        ([a, byCol, once], ctx) => {
            const cols = byCol !== undefined && toBool(scalarOf(byCol, ctx));
            const exactlyOnce = once !== undefined && toBool(scalarOf(once, ctx));
            const arr = cols ? transpose(toArray(a, ctx)) : toArray(a, ctx);
            const counts = new Map<string, number>();
            for (const row of arr.rows) counts.set(rowKey(row), (counts.get(rowKey(row)) ?? 0) + 1);
            const seen = new Set<string>();
            const out: Scalar[][] = [];
            for (const row of arr.rows) {
                const k = rowKey(row);
                if (seen.has(k)) continue;
                seen.add(k);
                if (exactlyOnce && counts.get(k) !== 1) continue;
                out.push(row);
            }
            const res = make(out);
            return cols ? transpose(res) : res;
        },
        "rss",
    ),
    VSTACK: stack(true),
    HSTACK: stack(false),
    TAKE: takeDrop(true),
    DROP: takeDrop(false),
    CHOOSEROWS: choose(false),
    CHOOSECOLS: choose(true),
    TOCOL: toVector(true),
    TOROW: toVector(false),
    WRAPROWS: wrap(true),
    WRAPCOLS: wrap(false),
    EXPAND: def(
        2,
        4,
        ([a, r, c, p], ctx) => {
            const arr = toArray(a, ctx);
            const rows = r === undefined ? arr.height : int(r, ctx);
            const cols = c === undefined ? arr.width : int(c, ctx);
            if (rows < arr.height || cols < arr.width) throw ERR.VALUE;
            const pad = p === undefined ? ERR.NA : scalarOf(p, ctx);
            return matrix(rows, cols, (i, j) =>
                i < arr.height && j < arr.width ? arr.get(i, j) : pad,
            );
        },
        "rssr",
    ),
    MAP: takingLambda(
        def(
            2,
            MANY,
            (args, ctx) => {
                const fn = lambdaArg(args.at(-1));
                const arrays = args.slice(0, -1).map((a) => toArray(a, ctx));
                const first = arrays[0];
                if (!first) throw ERR.VALUE;
                return matrix(first.height, first.width, (r, c) =>
                    single(
                        ctx.apply(
                            fn,
                            arrays.map((x) => x.get(r, c)),
                        ),
                        ctx,
                    ),
                );
            },
            "r",
        ),
    ),
    REDUCE: takingLambda(
        def(
            3,
            3,
            ([init, a, f], ctx) => {
                const fn = lambdaArg(f);
                let acc: Value = init ?? null;
                for (const v of toArray(a, ctx).rows.flat()) acc = ctx.apply(fn, [acc, v]);
                return acc;
            },
            "r",
        ),
    ),
    SCAN: takingLambda(
        def(
            3,
            3,
            ([init, a, f], ctx) => {
                const fn = lambdaArg(f);
                const arr = toArray(a, ctx);
                let acc: Value = init ?? null;
                return matrix(arr.height, arr.width, (r, c) => {
                    acc = ctx.apply(fn, [acc, arr.get(r, c)]);
                    return single(acc, ctx);
                });
            },
            "r",
        ),
    ),
    BYROW: takingLambda(
        def(
            2,
            2,
            ([a, f], ctx) => {
                const fn = lambdaArg(f);
                const arr = toArray(a, ctx);
                return matrix(arr.height, 1, (r) =>
                    single(ctx.apply(fn, [new ArrayValue([arr.rows[r] ?? []])]), ctx),
                );
            },
            "r",
        ),
    ),
    BYCOL: takingLambda(
        def(
            2,
            2,
            ([a, f], ctx) => {
                const fn = lambdaArg(f);
                const arr = transpose(toArray(a, ctx));
                return matrix(1, arr.height, (_r, c) =>
                    single(ctx.apply(fn, [transpose(new ArrayValue([arr.rows[c] ?? []]))]), ctx),
                );
            },
            "r",
        ),
    ),
    MAKEARRAY: takingLambda(
        def(
            3,
            3,
            ([r, c, f], ctx) => {
                const fn = lambdaArg(f);
                const rows = int(r, ctx);
                const cols = int(c, ctx);
                if (rows < 1 || cols < 1) throw ERR.CALC;
                return matrix(rows, cols, (i, j) => single(ctx.apply(fn, [i + 1, j + 1]), ctx));
            },
            "ssr",
        ),
    ),
};
