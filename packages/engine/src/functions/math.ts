import { round15 } from "../coerce";
import type { Context } from "../context";
import {
    type Arg,
    asGrid,
    checkNumber,
    clipArea,
    eachValue,
    int,
    num,
    numbersOf,
} from "../helpers";
import { CellError, ERR, RefValue, type Scalar } from "../values";
import { def, type FnTable, MANY } from "./registry";
import { percentile, quartileArg, stdev, variance } from "./stats";

const sum = (ns: number[]) => ns.reduce((s, x) => s + x, 0);

function scale(x: number, d: number, mode: (y: number) => number): number {
    const f = Math.pow(10, Math.trunc(d));
    const y = mode(round15(Math.abs(x) * f)) / f;
    return x < 0 ? -y : y;
}

export const roundHalfAway = (x: number, d: number) => scale(x, d, Math.round);

function gcd(a: number, b: number): number {
    let x = a;
    let y = b;
    while (y) [x, y] = [y, x % y];
    return x;
}

function factorial(n: number): number {
    let f = 1;
    for (let i = 2; i <= n; i++) f *= i;
    return f;
}

/** Whether a cell holds a SUBTOTAL or AGGREGATE formula, which those functions skip. */
function isSubtotal(ctx: Context, sheet: number, r: number, c: number): boolean {
    const f = ctx.host.formula(sheet, r, c);
    return f !== null && /\b(SUBTOTAL|AGGREGATE)\s*\(/i.test(f);
}

interface Gather {
    /** Leave out rows hidden by hand as well as filtered ones. */
    skipHidden: boolean;
    /** Leave out filtered rows. */
    skipFiltered: boolean;
    skipErrors: boolean;
    skipNested: boolean;
}

/** Values from references for SUBTOTAL and AGGREGATE, honouring their skip options. */
function gather(
    args: readonly Arg[],
    ctx: Context,
    g: Gather,
): { nums: number[]; nonBlank: number } {
    const nums: number[] = [];
    let nonBlank = 0;
    const take = (s: Scalar) => {
        if (s instanceof CellError) {
            if (g.skipErrors) return;
            throw s;
        }
        if (s !== null) nonBlank++;
        if (typeof s === "number") nums.push(s);
    };
    for (const a of args) {
        if (a instanceof RefValue) {
            for (const area of a.areas) {
                const x = clipArea(area, ctx);
                for (let r = x.r1; r <= x.r2; r++) {
                    if (g.skipFiltered && ctx.host.rowFiltered(x.sheet, r)) continue;
                    if (g.skipHidden && ctx.host.rowHidden(x.sheet, r)) continue;
                    for (let c = x.c1; c <= x.c2; c++) {
                        if (g.skipNested && isSubtotal(ctx, x.sheet, r, c)) continue;
                        take(ctx.host.cell(x.sheet, r, c));
                    }
                }
            }
        } else eachValue(a, ctx, take);
    }
    return { nums, nonBlank };
}

function aggregateBy(code: number, nums: number[], nonBlank: number, k?: number): number {
    switch (code) {
        case 1:
            if (!nums.length) throw ERR.DIV0;
            return sum(nums) / nums.length;
        case 2:
            return nums.length;
        case 3:
            return nonBlank;
        case 4:
            return nums.length ? Math.max(...nums) : 0;
        case 5:
            return nums.length ? Math.min(...nums) : 0;
        case 6:
            return nums.reduce((p, x) => p * x, 1);
        case 7:
            return stdev(nums, true);
        case 8:
            return stdev(nums, false);
        case 9:
            return sum(nums);
        case 10:
            return variance(nums, true);
        case 11:
            return variance(nums, false);
        case 12: {
            if (!nums.length) throw ERR.NUM;
            return percentile(nums, 0.5, true);
        }
        case 13: {
            const counts = new Map<number, number>();
            let best: number | undefined;
            let bestN = 1;
            for (const x of nums) {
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
        case 14:
        case 15: {
            const kk = Math.ceil(k ?? 0);
            if (kk < 1 || kk > nums.length) throw ERR.NUM;
            const sorted = [...nums].sort((a, b) => (code === 14 ? b - a : a - b));
            return sorted[kk - 1] ?? 0;
        }
        case 16:
            return percentile(nums, k ?? 0, true);
        case 17:
            return percentile(nums, quartileArg(k ?? 0), true);
        case 18:
            return percentile(nums, k ?? 0, false);
        case 19:
            return percentile(nums, quartileArg(k ?? 0), false);
        default:
            throw ERR.VALUE;
    }
}

export const MATH: FnTable = {
    SUM: def(1, MANY, (a, ctx) => sum(numbersOf(a, ctx)), "r"),
    PRODUCT: def(1, MANY, (a, ctx) => numbersOf(a, ctx).reduce((p, x) => p * x, 1), "r"),
    SUMSQ: def(1, MANY, (a, ctx) => sum(numbersOf(a, ctx).map((x) => x * x)), "r"),
    ROUND: def(2, 2, ([x, d], ctx) => roundHalfAway(num(x, ctx), num(d, ctx))),
    ROUNDUP: def(2, 2, ([x, d], ctx) => scale(num(x, ctx), num(d, ctx), Math.ceil)),
    ROUNDDOWN: def(2, 2, ([x, d], ctx) => scale(num(x, ctx), num(d, ctx), Math.floor)),
    MROUND: def(2, 2, ([x, m], ctx) => {
        const n = num(x, ctx);
        const k = num(m, ctx);
        if (k === 0) return 0;
        if (n * k < 0) throw ERR.NUM;
        return roundHalfAway(n / k, 0) * k;
    }),
    INT: def(1, 1, ([x], ctx) => Math.floor(round15(num(x, ctx)))),
    TRUNC: def(1, 2, ([x, d], ctx) => scale(num(x, ctx), num(d, ctx, 0), Math.floor)),
    ABS: def(1, 1, ([x], ctx) => Math.abs(num(x, ctx))),
    SIGN: def(1, 1, ([x], ctx) => Math.sign(num(x, ctx))),
    MOD: def(2, 2, ([a, b], ctx) => {
        const n = num(a, ctx);
        const d = num(b, ctx);
        if (d === 0) throw ERR.DIV0;
        return round15(n - d * Math.floor(n / d));
    }),
    QUOTIENT: def(2, 2, ([a, b], ctx) => {
        const d = num(b, ctx);
        if (d === 0) throw ERR.DIV0;
        return Math.trunc(num(a, ctx) / d);
    }),
    POWER: def(2, 2, ([a, b], ctx) => power(num(a, ctx), num(b, ctx))),
    SQRT: def(1, 1, ([x], ctx) => {
        const n = num(x, ctx);
        if (n < 0) throw ERR.NUM;
        return Math.sqrt(n);
    }),
    EXP: def(1, 1, ([x], ctx) => checkNumber(Math.exp(num(x, ctx)))),
    LN: def(1, 1, ([x], ctx) => {
        const n = num(x, ctx);
        if (n <= 0) throw ERR.NUM;
        return Math.log(n);
    }),
    LOG10: def(1, 1, ([x], ctx) => {
        const n = num(x, ctx);
        if (n <= 0) throw ERR.NUM;
        return Math.log10(n);
    }),
    LOG: def(1, 2, ([x, b], ctx) => {
        const n = num(x, ctx);
        const base = num(b, ctx, 10);
        if (n <= 0 || base <= 0) throw ERR.NUM;
        if (base === 1) throw ERR.DIV0;
        return round15(Math.log(n) / Math.log(base));
    }),
    PI: def(0, 0, () => Math.PI),
    SIN: def(1, 1, ([x], ctx) => Math.sin(num(x, ctx))),
    COS: def(1, 1, ([x], ctx) => Math.cos(num(x, ctx))),
    TAN: def(1, 1, ([x], ctx) => Math.tan(num(x, ctx))),
    ASIN: def(1, 1, ([x], ctx) => checkNumber(Math.asin(num(x, ctx)))),
    ACOS: def(1, 1, ([x], ctx) => checkNumber(Math.acos(num(x, ctx)))),
    ATAN: def(1, 1, ([x], ctx) => Math.atan(num(x, ctx))),
    ATAN2: def(2, 2, ([x, y], ctx) => {
        const a = num(x, ctx);
        const b = num(y, ctx);
        if (a === 0 && b === 0) throw ERR.DIV0;
        return Math.atan2(b, a);
    }),
    RADIANS: def(1, 1, ([x], ctx) => (num(x, ctx) * Math.PI) / 180),
    DEGREES: def(1, 1, ([x], ctx) => (num(x, ctx) * 180) / Math.PI),
    COMBIN: def(2, 2, ([n, k], ctx) => {
        const a = Math.trunc(num(n, ctx));
        const b = Math.trunc(num(k, ctx));
        if (a < 0 || b < 0 || b > a) throw ERR.NUM;
        let r = 1;
        for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i;
        return Math.round(r);
    }),
    PERMUT: def(2, 2, ([n, k], ctx) => {
        const a = Math.trunc(num(n, ctx));
        const b = Math.trunc(num(k, ctx));
        if (a < 0 || b < 0 || b > a) throw ERR.NUM;
        let r = 1;
        for (let i = 0; i < b; i++) r *= a - i;
        return r;
    }),
    CEILING: def(2, 2, ([x, s], ctx) => {
        const n = num(x, ctx);
        const sig = num(s, ctx);
        if (sig === 0) return 0;
        if (n > 0 && sig < 0) throw ERR.NUM;
        return Math.ceil(round15(n / sig)) * sig;
    }),
    FLOOR: def(2, 2, ([x, s], ctx) => {
        const n = num(x, ctx);
        const sig = num(s, ctx);
        if (sig === 0) {
            if (n === 0) return 0;
            throw ERR.DIV0;
        }
        if (n > 0 && sig < 0) throw ERR.NUM;
        return Math.floor(round15(n / sig)) * sig;
    }),
    "CEILING.MATH": def(1, 3, ([x, s, m], ctx) => {
        const n = num(x, ctx);
        const sig = Math.abs(num(s, ctx, 1));
        if (sig === 0) return 0;
        const away = n < 0 && num(m, ctx, 0) !== 0;
        return (away ? Math.floor(round15(n / sig)) : Math.ceil(round15(n / sig))) * sig;
    }),
    "FLOOR.MATH": def(1, 3, ([x, s, m], ctx) => {
        const n = num(x, ctx);
        const sig = Math.abs(num(s, ctx, 1));
        if (sig === 0) return 0;
        const toward = n < 0 && num(m, ctx, 0) !== 0;
        return (toward ? Math.ceil(round15(n / sig)) : Math.floor(round15(n / sig))) * sig;
    }),
    EVEN: def(1, 1, ([x], ctx) => {
        const n = num(x, ctx);
        const y = Math.ceil(Math.abs(n) / 2) * 2;
        return n < 0 ? -y : y;
    }),
    ODD: def(1, 1, ([x], ctx) => {
        const n = num(x, ctx);
        let y = Math.ceil(Math.abs(n));
        if (y % 2 === 0) y += 1;
        return n < 0 ? -y : y;
    }),
    GCD: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOf(a, ctx).map(Math.trunc);
            if (ns.some((x) => x < 0)) throw ERR.NUM;
            return ns.reduce(gcd, 0);
        },
        "r",
    ),
    LCM: def(
        1,
        MANY,
        (a, ctx) => {
            const ns = numbersOf(a, ctx).map(Math.trunc);
            if (ns.some((x) => x < 0)) throw ERR.NUM;
            return ns.reduce((l, x) => (l === 0 || x === 0 ? 0 : (l * x) / gcd(l, x)), 1);
        },
        "r",
    ),
    FACT: def(1, 1, ([x], ctx) => {
        const n = Math.trunc(num(x, ctx));
        if (n < 0) throw ERR.NUM;
        return checkNumber(factorial(n));
    }),
    RAND: def(0, 0, (_a, ctx) => ctx.host.random(), "s", true),
    RANDBETWEEN: def(
        2,
        2,
        ([lo, hi], ctx) => {
            const a = Math.ceil(num(lo, ctx));
            const b = Math.floor(num(hi, ctx));
            if (a > b) throw ERR.NUM;
            return a + Math.floor(ctx.host.random() * (b - a + 1));
        },
        "s",
        true,
    ),
    SUMPRODUCT: def(
        1,
        MANY,
        (a, ctx) => {
            const grids = a.map((x) => asGrid(x, ctx));
            const first = grids[0];
            if (!first) throw ERR.VALUE;
            if (grids.some((g) => g.height !== first.height || g.width !== first.width))
                throw ERR.VALUE;
            let total = 0;
            for (let r = 0; r < first.height; r++) {
                for (let c = 0; c < first.width; c++) {
                    let p = 1;
                    for (const g of grids) {
                        const v = g.get(r, c);
                        if (v instanceof CellError) throw v;
                        p *= typeof v === "number" ? v : 0;
                    }
                    total += p;
                }
            }
            return total;
        },
        "r",
    ),
    SUBTOTAL: def(
        2,
        MANY,
        ([f, ...refs], ctx) => {
            const code = int(f, ctx);
            const base = code > 100 ? code - 100 : code;
            if (base < 1 || base > 11) throw ERR.VALUE;
            const g = gather(refs, ctx, {
                skipHidden: code > 100,
                skipFiltered: true,
                skipErrors: false,
                skipNested: true,
            });
            return aggregateBy(base, g.nums, g.nonBlank);
        },
        "sr",
    ),
    AGGREGATE: def(
        3,
        MANY,
        ([f, o, ...refs], ctx) => {
            const code = int(f, ctx);
            const opt = int(o, ctx);
            if (code < 1 || code > 19 || opt < 0 || opt > 7) throw ERR.VALUE;
            const withK = code >= 14;
            const data = withK ? refs.slice(0, 1) : refs;
            const k = withK ? num(refs[1], ctx) : undefined;
            const g = gather(data, ctx, {
                skipNested: opt <= 3,
                skipHidden: opt % 2 === 1,
                skipFiltered: opt % 2 === 1,
                skipErrors: [2, 3, 6, 7].includes(opt),
            });
            return aggregateBy(code, g.nums, g.nonBlank, k);
        },
        "ssr",
    ),
};

export function power(base: number, exp: number): number {
    if (base === 0 && exp === 0) throw ERR.NUM;
    if (base === 0 && exp < 0) throw ERR.DIV0;
    const r = Math.pow(base, exp);
    if (Number.isNaN(r)) throw ERR.NUM;
    return checkNumber(r);
}
