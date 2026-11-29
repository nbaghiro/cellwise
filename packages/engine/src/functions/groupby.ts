// GROUPBY: groups rows by one or more key columns and aggregates value columns per group.
// PIVOTBY: the same, with a second set of keys across the columns.

import { toBool, toNumber } from "../coerce";
import type { Context } from "../context";
import { type Arg, int, numbersOf, toArray } from "../helpers";
import { ArrayValue, CellError, ERR, type LambdaValue, type Scalar } from "../values";
import { lambdaArg, single, sortCompare } from "./arrays";
import { def, type FnTable, takingLambda } from "./registry";

interface Group {
    /** The key of each level down to this group, as first seen. */
    keys: Scalar[];
    rows: number[];
    children: Group[];
    totals: Scalar[];
}

interface SortKey {
    /** A key column (0-based) or, past the keys, a value column's aggregate. */
    col: number;
    order: 1 | -1;
}

const groupKey = (v: Scalar) =>
    typeof v === "string"
        ? `s${v.toLowerCase()}`
        : v instanceof CellError
          ? `e${v.code}`
          : `${typeof v}${String(v)}`;

function headerMode(arg: Arg, values: ArrayValue, ctx: Context, levels: boolean) {
    if (arg === undefined) {
        const first = values.get(0, 0);
        const second = values.get(1, 0);
        const has = typeof first === "string" && typeof second === "number";
        return { has, show: has && levels, generate: false };
    }
    const mode = int(arg, ctx);
    if (mode < 0 || mode > 3) throw ERR.VALUE;
    return { has: mode === 1 || mode === 3, show: mode >= 2, generate: mode === 2 };
}

function sortKeys(arg: Arg, ctx: Context, keyCols: number, valueCols: number): SortKey[] {
    if (arg === undefined) return [{ col: 0, order: 1 }];
    const list = toArray(arg, ctx).rows.flat();
    const keys = list.map((v): SortKey => {
        const n = Math.trunc(toNumber(v));
        const col = Math.abs(n) - 1;
        if (n === 0 || col >= keyCols + valueCols) throw ERR.VALUE;
        return { col, order: n < 0 ? -1 : 1 };
    });
    // A list of sort columns may name only key columns.
    if (keys.length > 1 && keys.some((k) => k.col >= keyCols)) throw ERR.VALUE;
    return keys;
}

function compareGroups(a: Group, b: Group, level: number, sorts: SortKey[], keyCols: number) {
    for (const s of sorts) {
        let cmp = 0;
        if (s.col >= keyCols) {
            cmp = sortCompare(a.totals[s.col - keyCols] ?? null, b.totals[s.col - keyCols] ?? null);
        } else if (s.col === level || level < 0) {
            cmp = sortCompare(a.keys[s.col] ?? null, b.keys[s.col] ?? null);
        }
        if (cmp !== 0) return cmp * s.order;
    }
    const own = level < 0 ? a.keys.map((_k, i) => i) : [level];
    for (const i of own) {
        const cmp = sortCompare(a.keys[i] ?? null, b.keys[i] ?? null);
        if (cmp !== 0) return cmp;
    }
    return 0;
}

/** Splits rows into groups by the key columns from `level` on, as a tree. */
function groupRows(rows: number[], keys: ArrayValue, level: number, prefix: Scalar[]): Group[] {
    const byKey = new Map<string, Group>();
    for (const r of rows) {
        const v = keys.get(r, level);
        const k = groupKey(v);
        let g = byKey.get(k);
        if (!g) byKey.set(k, (g = { keys: [...prefix, v], rows: [], children: [], totals: [] }));
        g.rows.push(r);
    }
    const groups = [...byKey.values()];
    if (level + 1 < keys.width) {
        for (const g of groups) g.children = groupRows(g.rows, keys, level + 1, g.keys);
    }
    return groups;
}

/** Groups on the whole key, with no hierarchy, for field_relationship 1. */
function groupFlat(rows: number[], keys: ArrayValue): Group[] {
    const byKey = new Map<string, Group>();
    for (const r of rows) {
        const tuple = keys.rows[r] ?? [];
        const k = tuple.map(groupKey).join("\u0001");
        let g = byKey.get(k);
        if (!g) byKey.set(k, (g = { keys: tuple, rows: [], children: [], totals: [] }));
        g.rows.push(r);
    }
    return [...byKey.values()];
}

function aggregator(fn: LambdaValue, values: ArrayValue, rows: number[], ctx: Context) {
    // A function of two parameters, such as PERCENTOF, also gets the whole column.
    const pairs = fn.required >= 2;
    const all = Array.from(
        { length: values.width },
        (_x, c) => new ArrayValue(rows.map((r) => [values.get(r, c)])),
    );
    return (subset: number[]): Scalar[] =>
        all.map((whole, c) => {
            const part = new ArrayValue(subset.map((r) => [values.get(r, c)]));
            try {
                return single(ctx.apply(fn, pairs ? [part, whole] : [part]), ctx);
            } catch (e) {
                if (e instanceof CellError) return e;
                throw e;
            }
        });
}

/** Distinct keys of `keys` over `rows`, each with its rows, sorted by key in `order`. */
function distinct(rows: number[], keys: ArrayValue, order: 1 | -1): Group[] {
    const groups = groupFlat(rows, keys);
    return groups.sort((a, b) => {
        for (let i = 0; i < keys.width; i++) {
            const cmp = sortCompare(a.keys[i] ?? null, b.keys[i] ?? null);
            if (cmp !== 0) return cmp * order;
        }
        return 0;
    });
}

const orderOf = (arg: Arg, ctx: Context): 1 | -1 =>
    arg === undefined ? 1 : int(arg, ctx) < 0 ? -1 : 1;

const totalsOf = (arg: Arg, ctx: Context): boolean => {
    if (arg === undefined) return true;
    const n = int(arg, ctx);
    if (Math.abs(n) > 2) throw ERR.VALUE;
    return n !== 0;
};

/**
 * PIVOTBY with one value column: row keys down the side, column keys across the top, a Total row
 * and column unless the depths turn them off. Cells with no rows stay empty.
 */
function pivotBy(args: Arg[], ctx: Context): ArrayValue {
    const [rf, cf, vals, f, hdr, rowDepth, rowSort, colDepth, colSort, filterArg, relArg] = args;
    const rowKeys = toArray(rf, ctx);
    const colKeys = toArray(cf, ctx);
    const values = toArray(vals, ctx);
    if (rowKeys.height !== values.height || colKeys.height !== values.height) throw ERR.VALUE;
    if (values.width !== 1) throw ERR.VALUE;
    const fn = lambdaArg(f);
    const headers = headerMode(hdr, values, ctx, false);
    const first = headers.has ? 1 : 0;
    let rows = Array.from({ length: values.height - first }, (_x, i) => i + first);
    if (filterArg !== undefined) {
        const list = toArray(filterArg, ctx).rows.flat();
        const offset = list.length === values.height ? 0 : -first;
        if (list.length !== values.height && list.length !== rows.length) throw ERR.VALUE;
        rows = rows.filter((r) => {
            const v = list[r + offset] ?? null;
            if (v instanceof CellError) throw v;
            return toBool(v);
        });
    }
    if (!rows.length) throw ERR.CALC;
    const relative = relArg === undefined ? 0 : int(relArg, ctx);
    if (relative < 0 || relative > 4) throw ERR.VALUE;

    const down = distinct(rows, rowKeys, orderOf(rowSort, ctx));
    const across = distinct(rows, colKeys, orderOf(colSort, ctx));
    const rowTotals = totalsOf(rowDepth, ctx);
    const colTotals = totalsOf(colDepth, ctx);
    const pairs = fn.required >= 2;
    const column = (subset: number[]) => new ArrayValue(subset.map((r) => [values.get(r, 0)]));
    const inSet = (set: number[]) => {
        const has = new Set(set);
        return (r: number) => has.has(r);
    };
    const cell = (subset: number[], down_: number[], across_: number[]): Scalar => {
        if (!subset.length) return "";
        // relative_to: 0 and 3 the column's total, 1 and 4 the row's, 2 the grand total.
        const whole = relative === 2 ? rows : relative === 1 || relative === 4 ? down_ : across_;
        try {
            return single(
                ctx.apply(fn, pairs ? [column(subset), column(whole)] : [column(subset)]),
                ctx,
            );
        } catch (e) {
            if (e instanceof CellError) return e;
            throw e;
        }
    };
    const lines = [...down.map((g) => ({ keys: g.keys, rows: g.rows }))];
    if (rowTotals) lines.push({ keys: ["Total"], rows });
    const cols = [...across.map((g) => ({ keys: g.keys, rows: g.rows }))];
    if (colTotals) cols.push({ keys: ["Total"], rows });

    const pad = (ks: Scalar[], width: number) =>
        Array.from({ length: width }, (_x, i): Scalar => (i < ks.length ? (ks[i] ?? "") : ""));
    const out: Scalar[][] = [];
    for (let level = 0; level < colKeys.width; level++) {
        out.push([
            ...pad([], rowKeys.width),
            ...cols.map((c): Scalar => (c.keys.length > level ? (c.keys[level] ?? "") : "")),
        ]);
    }
    for (const line of lines) {
        const inLine = inSet(line.rows);
        out.push([
            ...pad(line.keys, rowKeys.width),
            ...cols.map((c) => cell(c.rows.filter(inLine), line.rows, c.rows)),
        ]);
    }
    return new ArrayValue(out);
}

export const GROUPBY_FNS: FnTable = {
    GROUPBY: takingLambda(
        def(
            3,
            8,
            ([rf, vals, f, hdr, depthArg, sortArg, filterArg, relArg], ctx) => {
                const keys = toArray(rf, ctx);
                const values = toArray(vals, ctx);
                if (keys.height !== values.height) throw ERR.VALUE;
                const fn = lambdaArg(f);
                const levels = keys.width > 1 || values.width > 1;
                const headers = headerMode(hdr, values, ctx, levels);
                const first = headers.has ? 1 : 0;
                const table = relArg !== undefined && int(relArg, ctx) === 1;

                let rows = Array.from({ length: keys.height - first }, (_x, i) => i + first);
                if (filterArg !== undefined) {
                    const flags = toArray(filterArg, ctx);
                    if (flags.width !== 1 && flags.height !== 1) throw ERR.VALUE;
                    const list = flags.rows.flat();
                    const offset = list.length === keys.height ? 0 : -first;
                    if (list.length !== keys.height && list.length !== rows.length) throw ERR.VALUE;
                    rows = rows.filter((r) => {
                        const v = list[r + offset] ?? null;
                        if (v instanceof CellError) throw v;
                        return toBool(v);
                    });
                }
                if (!rows.length) throw ERR.CALC;

                const auto = depthArg === undefined;
                const depth = auto ? (table ? 1 : 2) : int(depthArg, ctx);
                const subLevels = Math.min(Math.abs(depth) - 1, keys.width - 1);
                if (table && !auto && Math.abs(depth) > 1) throw ERR.VALUE;
                const totalsFirst = depth < 0;
                const sorts = sortKeys(sortArg, ctx, keys.width, values.width);

                const aggregate = aggregator(fn, values, rows, ctx);
                const tree = table ? groupFlat(rows, keys) : groupRows(rows, keys, 0, []);
                const fill = (gs: Group[]) => {
                    for (const g of gs) {
                        g.totals = aggregate(g.rows);
                        fill(g.children);
                    }
                };
                fill(tree);

                const out: Scalar[][] = [];
                const line = (ks: Scalar[], totals: Scalar[]) => {
                    const padded = Array.from({ length: keys.width }, (_x, i) =>
                        i < ks.length ? (ks[i] ?? "") : "",
                    );
                    out.push([...padded, ...totals]);
                };
                const emit = (gs: Group[], level: number) => {
                    const sorted = [...gs].sort((a, b) =>
                        compareGroups(a, b, table ? -1 : level, sorts, keys.width),
                    );
                    for (const g of sorted) {
                        if (!g.children.length) {
                            line(g.keys, g.totals);
                            continue;
                        }
                        const sub = level < subLevels;
                        if (sub && totalsFirst) line(g.keys, g.totals);
                        emit(g.children, level + 1);
                        if (sub && !totalsFirst) line(g.keys, g.totals);
                    }
                };
                const grand = depth !== 0 ? aggregate(rows) : null;
                if (grand && totalsFirst) line(["Total"], grand);
                emit(tree, 0);
                if (grand && !totalsFirst) line(["Total"], grand);

                if (headers.show) {
                    const head = (a: ArrayValue, label: string) =>
                        Array.from({ length: a.width }, (_x, c): Scalar =>
                            headers.generate ? `${label} ${c + 1}` : (a.get(0, c) ?? ""),
                        );
                    out.unshift([...head(keys, "Row Field"), ...head(values, "Value")]);
                }
                return new ArrayValue(out);
            },
            "r",
        ),
    ),
    PIVOTBY: takingLambda(def(4, 11, pivotBy, "r")),
    PERCENTOF: def(
        2,
        2,
        ([part, whole], ctx) => {
            const total = numbersOf([whole], ctx).reduce((s, x) => s + x, 0);
            if (total === 0) throw ERR.DIV0;
            return numbersOf([part], ctx).reduce((s, x) => s + x, 0) / total;
        },
        "r",
    ),
};
