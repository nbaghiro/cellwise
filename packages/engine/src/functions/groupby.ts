// GROUPBY: groups rows by one or more key columns and aggregates value columns per group.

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
