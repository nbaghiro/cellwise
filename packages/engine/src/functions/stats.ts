import { parseNumberText, toNumber } from "../coerce";
import { type Arg, asGrid, eachValue, num, numbersOf } from "../helpers";
import { ArrayValue, CellError, ERR } from "../values";
import { def, type FnTable, MANY } from "./registry";

const sum = (ns: number[]) => ns.reduce((s, x) => s + x, 0);

export function variance(ns: number[], sample: boolean): number {
    const n = ns.length;
    if (n < (sample ? 2 : 1)) throw ERR.DIV0;
    const mean = sum(ns) / n;
    return ns.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (sample ? n - 1 : n);
}

export const stdev = (ns: number[], sample: boolean) => Math.sqrt(variance(ns, sample));

export function percentile(ns: number[], p: number, inclusive: boolean): number {
    const n = ns.length;
    if (!n) throw ERR.NUM;
    const s = [...ns].sort((a, b) => a - b);
    let rank: number;
    if (inclusive) {
        if (p < 0 || p > 1) throw ERR.NUM;
        rank = p * (n - 1);
    } else {
        if (p <= 0 || p >= 1) throw ERR.NUM;
        rank = p * (n + 1) - 1;
        if (rank < 0 || rank > n - 1) throw ERR.NUM;
    }
    const lo = Math.floor(rank);
    const a = s[lo] ?? 0;
    const b = s[Math.min(lo + 1, n - 1)] ?? a;
    return a + (rank - lo) * (b - a);
}

export function quartileArg(q: number): number {
    const k = Math.trunc(q);
    if (k < 0 || k > 4) throw ERR.NUM;
    return k / 4;
}

function count(args: readonly Arg[], ctx: Parameters<typeof eachValue>[1]): number {
    let n = 0;
    for (const a of args) {
        eachValue(a, ctx, (s, direct) => {
            if (typeof s === "number") n++;
            else if (direct && typeof s === "boolean") n++;
            else if (direct && typeof s === "string" && parseNumberText(s) !== null) n++;
        });
    }
    return n;
}

/**
 * Numbers for AVERAGEA, MAXA and MINA. In references and arrays, TRUE is 1, FALSE and any text
 * are 0 and empty cells are skipped; typed arguments are coerced as SUM does.
 */
function numbersOfA(args: readonly Arg[], ctx: Parameters<typeof eachValue>[1]): number[] {
    const out: number[] = [];
    for (const a of args) {
        eachValue(a, ctx, (s, direct) => {
            if (s instanceof CellError) throw s;
            if (s === null) return;
            if (direct) out.push(toNumber(s));
            else if (typeof s === "number") out.push(s);
            else out.push(s === true ? 1 : 0);
        });
    }
    return out;
}

function pairs(xa: Arg, ya: Arg, ctx: Parameters<typeof asGrid>[1]): [number[], number[]] {
    const x = asGrid(xa, ctx);
    const y = asGrid(ya, ctx);
    if (x.height * x.width !== y.height * y.width) throw ERR.NA;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < x.height * x.width; i++) {
        const p = x.get(Math.floor(i / x.width), i % x.width);
        const q = y.get(Math.floor(i / y.width), i % y.width);
        if (p instanceof CellError) throw p;
        if (q instanceof CellError) throw q;
        if (typeof p === "number" && typeof q === "number") {
            xs.push(p);
            ys.push(q);
        }
    }
    return [xs, ys];
}

function slope(xs: number[], ys: number[]): { slope: number; intercept: number } {
    const n = xs.length;
    if (n < 1) throw ERR.DIV0;
    const mx = sum(xs) / n;
    const my = sum(ys) / n;
    let sxy = 0;
    let sxx = 0;
    for (let i = 0; i < n; i++) {
        const dx = (xs[i] ?? 0) - mx;
        sxy += dx * ((ys[i] ?? 0) - my);
        sxx += dx * dx;
    }
    if (sxx === 0) throw ERR.DIV0;
    const b = sxy / sxx;
    return { slope: b, intercept: my - b * mx };
}

function rank(x: number, ns: number[], ascending: boolean): { first: number; ties: number } {
    if (!ns.includes(x)) throw ERR.NA;
    const before = ns.filter((v) => (ascending ? v < x : v > x)).length;
    return { first: before + 1, ties: ns.filter((v) => v === x).length };
}

function mode(ns: number[]): number {
    const counts = new Map<number, number>();
    let best: number | undefined;
    let bestN = 1;
    for (const x of ns) {
        const n = (counts.get(x) ?? 0) + 1;
        counts.set(x, n);
        if (n > bestN) {
            bestN = n;
            best = x;
        }
    }
    if (best === undefined) throw ERR.NA;
    return best;
}

const sampleVar = def(1, MANY, (a, ctx) => variance(numbersOf(a, ctx), true), "r");
const popVar = def(1, MANY, (a, ctx) => variance(numbersOf(a, ctx), false), "r");
const sampleSd = def(1, MANY, (a, ctx) => stdev(numbersOf(a, ctx), true), "r");
const popSd = def(1, MANY, (a, ctx) => stdev(numbersOf(a, ctx), false), "r");
const median = def(1, MANY, (a, ctx) => percentile(numbersOf(a, ctx), 0.5, true), "r");
const modeFn = def(1, MANY, (a, ctx) => mode(numbersOf(a, ctx)), "r");
const rankEq = def(
    2,
    3,
    ([x, ref, order], ctx) => {
        const ns = numbersOf([ref], ctx);
        return rank(num(x, ctx), ns, num(order, ctx, 0) !== 0).first;
    },
    "srs",
);
const pctInc = def(2, 2, ([r, p], ctx) => percentile(numbersOf([r], ctx), num(p, ctx), true), "rs");
const quartInc = def(
    2,
    2,
    ([r, q], ctx) => percentile(numbersOf([r], ctx), quartileArg(num(q, ctx)), true),
    "rs",
);
const forecast = def(
    3,
    3,
    ([x, ys, xs], ctx) => {
        const [px, py] = pairs(xs, ys, ctx);
        const f = slope(px, py);
        return f.intercept + f.slope * num(x, ctx);
    },
    "srr",
);

export const STATS: FnTable = {
    AVERAGE: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOf(a, ctx);
            if (!ns.length) throw ERR.DIV0;
            return sum(ns) / ns.length;
        },
        "r",
    ),
    MIN: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOf(a, ctx);
            return ns.length ? Math.min(...ns) : 0;
        },
        "r",
    ),
    MAX: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOf(a, ctx);
            return ns.length ? Math.max(...ns) : 0;
        },
        "r",
    ),
    AVERAGEA: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOfA(a, ctx);
            if (!ns.length) throw ERR.DIV0;
            return sum(ns) / ns.length;
        },
        "r",
    ),
    MINA: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOfA(a, ctx);
            return ns.length ? Math.min(...ns) : 0;
        },
        "r",
    ),
    MAXA: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOfA(a, ctx);
            return ns.length ? Math.max(...ns) : 0;
        },
        "r",
    ),
    COUNT: def(1, MANY, (a, ctx) => count(a, ctx), "r"),
    COUNTA: def(
        1,
        MANY,
        (a, ctx) => {
            let n = 0;
            for (const x of a) {
                if (x === undefined) continue;
                eachValue(x, ctx, (s, direct) => {
                    if (s !== null || direct) n++;
                });
            }
            return n;
        },
        "r",
    ),
    COUNTBLANK: def(
        1,
        1,
        ([r], ctx) => {
            let n = 0;
            eachValue(r, ctx, (s) => {
                if (s === null || s === "") n++;
            });
            return n;
        },
        "r",
    ),
    MEDIAN: median,
    MODE: modeFn,
    "MODE.SNGL": modeFn,
    LARGE: def(
        2,
        2,
        ([r, k], ctx) => {
            const ns = numbersOf([r], ctx).sort((a, b) => b - a);
            const i = Math.ceil(num(k, ctx));
            if (i < 1 || i > ns.length) throw ERR.NUM;
            return ns[i - 1] ?? 0;
        },
        "rs",
    ),
    SMALL: def(
        2,
        2,
        ([r, k], ctx) => {
            const ns = numbersOf([r], ctx).sort((a, b) => a - b);
            const i = Math.ceil(num(k, ctx));
            if (i < 1 || i > ns.length) throw ERR.NUM;
            return ns[i - 1] ?? 0;
        },
        "rs",
    ),
    RANK: rankEq,
    "RANK.EQ": rankEq,
    "RANK.AVG": def(
        2,
        3,
        ([x, ref, order], ctx) => {
            const r = rank(num(x, ctx), numbersOf([ref], ctx), num(order, ctx, 0) !== 0);
            return r.first + (r.ties - 1) / 2;
        },
        "srs",
    ),
    VAR: sampleVar,
    "VAR.S": sampleVar,
    VARP: popVar,
    "VAR.P": popVar,
    STDEV: sampleSd,
    "STDEV.S": sampleSd,
    STDEVP: popSd,
    "STDEV.P": popSd,
    PERCENTILE: pctInc,
    "PERCENTILE.INC": pctInc,
    "PERCENTILE.EXC": def(
        2,
        2,
        ([r, p], ctx) => percentile(numbersOf([r], ctx), num(p, ctx), false),
        "rs",
    ),
    QUARTILE: quartInc,
    "QUARTILE.INC": quartInc,
    "QUARTILE.EXC": def(
        2,
        2,
        ([r, q], ctx) => percentile(numbersOf([r], ctx), quartileArg(num(q, ctx)), false),
        "rs",
    ),
    CORREL: def(
        2,
        2,
        ([a, b], ctx) => {
            const [xs, ys] = pairs(a, b, ctx);
            const n = xs.length;
            if (n < 2) throw ERR.DIV0;
            const mx = sum(xs) / n;
            const my = sum(ys) / n;
            let sxy = 0;
            let sxx = 0;
            let syy = 0;
            for (let i = 0; i < n; i++) {
                const dx = (xs[i] ?? 0) - mx;
                const dy = (ys[i] ?? 0) - my;
                sxy += dx * dy;
                sxx += dx * dx;
                syy += dy * dy;
            }
            if (sxx === 0 || syy === 0) throw ERR.DIV0;
            return sxy / Math.sqrt(sxx * syy);
        },
        "r",
    ),
    SLOPE: def(2, 2, ([ys, xs], ctx) => slope(...pairs(xs, ys, ctx)).slope, "r"),
    INTERCEPT: def(2, 2, ([ys, xs], ctx) => slope(...pairs(xs, ys, ctx)).intercept, "r"),
    FORECAST: forecast,
    "FORECAST.LINEAR": forecast,
    FREQUENCY: def(
        2,
        2,
        ([data, bins], ctx) => {
            const ns = numbersOf([data], ctx);
            const bs = numbersOf([bins], ctx);
            const order = bs.map((b, i) => [b, i] as const).sort((p, q) => p[0] - q[0]);
            const counts = new Array<number>(bs.length + 1).fill(0);
            for (const x of ns) {
                const hit = order.find(([b]) => x <= b);
                const at = hit ? hit[1] : bs.length;
                counts[at] = (counts[at] ?? 0) + 1;
            }
            return new ArrayValue(counts.map((c) => [c]));
        },
        "r",
    ),
};
