import type { Context } from "../context";
import { criterion, type Predicate } from "../criteria";
import { type Arg, areaGrid, asGrid, type Grid2D, scalarOf } from "../helpers";
import { CellError, ERR, RefValue, type Scalar } from "../values";
import { def, type FnTable, MANY } from "./registry";

/** SUMIF's sum range takes the shape of the criteria range, from its own top-left cell. */
function resized(v: Arg, like: Grid2D, ctx: Context): Grid2D {
    if (v instanceof RefValue) {
        const a = v.single;
        if (!a) throw ERR.VALUE;
        return areaGrid({ ...a, r2: a.r1 + like.height - 1, c2: a.c1 + like.width - 1 }, ctx);
    }
    return asGrid(v, ctx);
}

interface Test {
    grid: Grid2D;
    pass: Predicate;
}

function tests(pairs: readonly Arg[], ctx: Context, like?: Grid2D): Test[] {
    const out: Test[] = [];
    for (let i = 0; i < pairs.length; i += 2) {
        const grid = asGrid(pairs[i], ctx);
        if (like && (grid.height !== like.height || grid.width !== like.width)) throw ERR.VALUE;
        out.push({ grid, pass: criterion(scalarOf(pairs[i + 1], ctx)) });
    }
    const first = out[0];
    if (!first) throw ERR.VALUE;
    if (out.some((t) => t.grid.height !== first.grid.height || t.grid.width !== first.grid.width)) {
        throw ERR.VALUE;
    }
    return out;
}

/** Values of `target` in the cells where every test passes. */
function matching(target: Grid2D | null, ts: Test[]): Scalar[] {
    const first = ts[0];
    if (!first) return [];
    const out: Scalar[] = [];
    const { height, width } = first.grid;
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            if (ts.every((t) => t.pass(t.grid.get(r, c))))
                out.push(target ? target.get(r, c) : true);
        }
    }
    return out;
}

function numbers(vs: Scalar[]): number[] {
    const out: number[] = [];
    for (const v of vs) {
        if (v instanceof CellError) throw v;
        if (typeof v === "number") out.push(v);
    }
    return out;
}

const sum = (ns: number[]) => ns.reduce((s, x) => s + x, 0);
const average = (ns: number[]) => {
    if (!ns.length) throw ERR.DIV0;
    return sum(ns) / ns.length;
};

function sumOrAverage(average_: boolean) {
    return def(
        2,
        3,
        ([range, crit, target], ctx) => {
            const ts = tests([range, crit], ctx);
            const g = ts[0]?.grid;
            if (!g) throw ERR.VALUE;
            const ns = numbers(matching(target === undefined ? g : resized(target, g, ctx), ts));
            return average_ ? average(ns) : sum(ns);
        },
        "rsr",
    );
}

function ifs(reduce: (ns: number[]) => number) {
    return def(
        3,
        MANY,
        ([target, ...pairs], ctx) => {
            const g = asGrid(target, ctx);
            return reduce(numbers(matching(g, tests(pairs, ctx, g))));
        },
        "rrs+",
    );
}

export const CONDITIONAL: FnTable = {
    SUMIF: sumOrAverage(false),
    AVERAGEIF: sumOrAverage(true),
    COUNTIF: def(
        2,
        2,
        ([range, crit], ctx) => matching(null, tests([range, crit], ctx)).length,
        "rs",
    ),
    COUNTIFS: def(2, MANY, (pairs, ctx) => matching(null, tests(pairs, ctx)).length, "rs+"),
    SUMIFS: ifs(sum),
    AVERAGEIFS: ifs(average),
    MAXIFS: ifs((ns) => (ns.length ? Math.max(...ns) : 0)),
    MINIFS: ifs((ns) => (ns.length ? Math.min(...ns) : 0)),
};
