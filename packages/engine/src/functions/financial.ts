import type { Context } from "../context";
import { type Arg, asGrid, checkNumber, eachValue, num } from "../helpers";
import { CellError, ERR } from "../values";
import { def, type FnTable, MANY } from "./registry";

function pmt(rate: number, nper: number, pv: number, fv: number, type: number): number {
    if (nper === 0) throw ERR.NUM;
    if (rate === 0) return -(pv + fv) / nper;
    const f = Math.pow(1 + rate, nper);
    return (-rate * (pv * f + fv)) / ((1 + rate * type) * (f - 1));
}

function fv(rate: number, nper: number, payment: number, pv: number, type: number): number {
    if (rate === 0) return -(pv + payment * nper);
    const f = Math.pow(1 + rate, nper);
    return -(pv * f + (payment * (1 + rate * type) * (f - 1)) / rate);
}

function pv(rate: number, nper: number, payment: number, fvalue: number, type: number): number {
    if (rate === 0) return -(fvalue + payment * nper);
    const f = Math.pow(1 + rate, nper);
    return -(fvalue + (payment * (1 + rate * type) * (f - 1)) / rate) / f;
}

function ipmt(
    rate: number,
    per: number,
    nper: number,
    pvalue: number,
    fvalue: number,
    type: number,
): number {
    if (per < 1 || per > nper) throw ERR.NUM;
    const payment = pmt(rate, nper, pvalue, fvalue, type);
    if (type === 1) {
        if (per === 1) return 0;
        return (fv(rate, per - 2, payment, pvalue, 1) - payment) * rate;
    }
    return fv(rate, per - 1, payment, pvalue, 0) * rate;
}

/** Newton's method from a guess, falling back to bisection when it fails to converge. */
function solve(f: (x: number) => number, guess: number, lo = -0.9999999, hi = 10): number {
    let x = guess;
    for (let i = 0; i < 100; i++) {
        const y = f(x);
        if (Math.abs(y) < 1e-10) return x;
        const h = 1e-7;
        const d = (f(x + h) - y) / h;
        if (!Number.isFinite(d) || d === 0) break;
        const next = x - y / d;
        if (!Number.isFinite(next)) break;
        if (Math.abs(next - x) < 1e-12) return next;
        x = next;
    }
    let a = lo;
    let b = hi;
    let fa = f(a);
    const fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb) || fa * fb > 0) throw ERR.NUM;
    for (let i = 0; i < 300; i++) {
        const m = (a + b) / 2;
        const fm = f(m);
        if (Math.abs(fm) < 1e-10 || b - a < 1e-15) return m;
        if (fa * fm < 0) b = m;
        else {
            a = m;
            fa = fm;
        }
    }
    throw ERR.NUM;
}

function cashflows(v: Arg, ctx: Context): number[] {
    const out: number[] = [];
    eachValue(v, ctx, (s, direct) => {
        if (s instanceof CellError) throw s;
        if (typeof s === "number") out.push(s);
        else if (direct && typeof s === "boolean") out.push(s ? 1 : 0);
    });
    return out;
}

function pairsOf(values: Arg, dates: Arg, ctx: Context): { vs: number[]; ds: number[] } {
    const vg = asGrid(values, ctx);
    const dg = asGrid(dates, ctx);
    const n = vg.height * vg.width;
    if (n !== dg.height * dg.width) throw ERR.NUM;
    const vs: number[] = [];
    const ds: number[] = [];
    for (let i = 0; i < n; i++) {
        const v = vg.get(Math.floor(i / vg.width), i % vg.width);
        const d = dg.get(Math.floor(i / dg.width), i % dg.width);
        if (v instanceof CellError) throw v;
        if (d instanceof CellError) throw d;
        if (typeof v !== "number" || typeof d !== "number") throw ERR.VALUE;
        vs.push(v);
        ds.push(Math.floor(d));
    }
    const first = ds[0] ?? 0;
    if (ds.some((d) => d < first)) throw ERR.NUM;
    return { vs, ds };
}

const xnpv = (rate: number, vs: number[], ds: number[]) => {
    const d0 = ds[0] ?? 0;
    return vs.reduce((s, v, i) => s + v / Math.pow(1 + rate, ((ds[i] ?? d0) - d0) / 365), 0);
};

export const FINANCIAL: FnTable = {
    PMT: def(3, 5, ([r, n, p, f, t], ctx) =>
        checkNumber(
            pmt(num(r, ctx), num(n, ctx), num(p, ctx), num(f, ctx, 0), num(t, ctx, 0) ? 1 : 0),
        ),
    ),
    FV: def(3, 5, ([r, n, p, v, t], ctx) =>
        checkNumber(
            fv(num(r, ctx), num(n, ctx), num(p, ctx), num(v, ctx, 0), num(t, ctx, 0) ? 1 : 0),
        ),
    ),
    PV: def(3, 5, ([r, n, p, f, t], ctx) =>
        checkNumber(
            pv(num(r, ctx), num(n, ctx), num(p, ctx), num(f, ctx, 0), num(t, ctx, 0) ? 1 : 0),
        ),
    ),
    NPER: def(3, 5, ([r, p, v, f, t], ctx) => {
        const rate = num(r, ctx);
        const payment = num(p, ctx);
        const pvalue = num(v, ctx);
        const fvalue = num(f, ctx, 0);
        const type = num(t, ctx, 0) ? 1 : 0;
        if (rate === 0) {
            if (payment === 0) throw ERR.NUM;
            return -(pvalue + fvalue) / payment;
        }
        const k = payment * (1 + rate * type);
        const x = (k - fvalue * rate) / (k + pvalue * rate);
        if (x <= 0) throw ERR.NUM;
        return checkNumber(Math.log(x) / Math.log(1 + rate));
    }),
    RATE: def(3, 6, ([n, p, v, f, t, g], ctx) => {
        const nper = num(n, ctx);
        const payment = num(p, ctx);
        const pvalue = num(v, ctx);
        const fvalue = num(f, ctx, 0);
        const type = num(t, ctx, 0) ? 1 : 0;
        const guess = num(g, ctx, 0.1);
        return solve((r) => {
            if (Math.abs(r) < 1e-12) return pvalue + payment * nper + fvalue;
            const x = Math.pow(1 + r, nper);
            return pvalue * x + (payment * (1 + r * type) * (x - 1)) / r + fvalue;
        }, guess);
    }),
    IPMT: def(4, 6, ([r, per, n, v, f, t], ctx) =>
        checkNumber(
            ipmt(
                num(r, ctx),
                num(per, ctx),
                num(n, ctx),
                num(v, ctx),
                num(f, ctx, 0),
                num(t, ctx, 0) ? 1 : 0,
            ),
        ),
    ),
    PPMT: def(4, 6, ([r, per, n, v, f, t], ctx) => {
        const rate = num(r, ctx);
        const nper = num(n, ctx);
        const pvalue = num(v, ctx);
        const fvalue = num(f, ctx, 0);
        const type = num(t, ctx, 0) ? 1 : 0;
        const payment = pmt(rate, nper, pvalue, fvalue, type);
        return checkNumber(payment - ipmt(rate, num(per, ctx), nper, pvalue, fvalue, type));
    }),
    NPV: def(
        2,
        MANY,
        ([r, ...flows], ctx) => {
            const rate = num(r, ctx);
            if (rate === -1) throw ERR.DIV0;
            const vs = flows.flatMap((x) => cashflows(x, ctx));
            return vs.reduce((s, v, i) => s + v / Math.pow(1 + rate, i + 1), 0);
        },
        "sr",
    ),
    IRR: def(
        1,
        2,
        ([vals, g], ctx) => {
            const vs = cashflows(vals, ctx);
            if (!vs.some((v) => v > 0) || !vs.some((v) => v < 0)) throw ERR.NUM;
            return solve(
                (r) => vs.reduce((s, v, i) => s + v / Math.pow(1 + r, i), 0),
                num(g, ctx, 0.1),
            );
        },
        "rs",
    ),
    XNPV: def(
        3,
        3,
        ([r, vals, dates], ctx) => {
            const { vs, ds } = pairsOf(vals, dates, ctx);
            return xnpv(num(r, ctx), vs, ds);
        },
        "srr",
    ),
    XIRR: def(
        2,
        3,
        ([vals, dates, g], ctx) => {
            const { vs, ds } = pairsOf(vals, dates, ctx);
            if (!vs.some((v) => v > 0) || !vs.some((v) => v < 0)) throw ERR.NUM;
            return solve((r) => xnpv(r, vs, ds), num(g, ctx, 0.1));
        },
        "rrs",
    ),
    SLN: def(3, 3, ([c, s, l], ctx) => {
        const life = num(l, ctx);
        if (life === 0) throw ERR.DIV0;
        return (num(c, ctx) - num(s, ctx)) / life;
    }),
    DB: def(4, 5, ([c, s, l, p, m], ctx) => {
        const cost = num(c, ctx);
        const salvage = num(s, ctx);
        const life = num(l, ctx);
        const period = num(p, ctx);
        const month = num(m, ctx, 12);
        if (cost < 0 || salvage < 0 || life <= 0 || period <= 0 || month < 1 || month > 12)
            throw ERR.NUM;
        if (period > life + (month < 12 ? 1 : 0)) throw ERR.NUM;
        const rate =
            cost === 0 ? 1 : Math.round((1 - Math.pow(salvage / cost, 1 / life)) * 1000) / 1000;
        let total = 0;
        let dep = 0;
        for (let i = 1; i <= period; i++) {
            if (i === 1) dep = (cost * rate * month) / 12;
            else if (i === Math.floor(life) + 1) dep = ((cost - total) * rate * (12 - month)) / 12;
            else dep = (cost - total) * rate;
            total += dep;
        }
        return dep;
    }),
    DDB: def(4, 5, ([c, s, l, p, f], ctx) => {
        const cost = num(c, ctx);
        const salvage = num(s, ctx);
        const life = num(l, ctx);
        const period = num(p, ctx);
        const factor = num(f, ctx, 2);
        if (cost < 0 || salvage < 0 || life <= 0 || period <= 0 || period > life || factor <= 0) {
            throw ERR.NUM;
        }
        let book = cost;
        let dep = 0;
        for (let i = 1; i <= period; i++) {
            dep = Math.max(0, Math.min(book * (factor / life), book - salvage));
            book -= dep;
        }
        return dep;
    }),
};
