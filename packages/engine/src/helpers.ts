import { MAX_COLS, MAX_ROWS } from "./address";
import { toNumber, toText } from "./coerce";
import type { Context } from "./context";
import {
    type Area,
    ArrayValue,
    CellError,
    ERR,
    LambdaValue,
    RefValue,
    type Scalar,
    type Value,
} from "./values";

export type Arg = Value | undefined;

/** A rectangular view of a reference, an array or a single value. */
export interface Grid2D {
    readonly height: number;
    readonly width: number;
    get(r: number, c: number): Scalar;
}

/** Clips whole-column and whole-row areas to the used part of the sheet. */
export function clipArea(a: Area, ctx: Context): Area {
    const toEdge = a.r2 >= MAX_ROWS - 1 || a.c2 >= MAX_COLS - 1;
    if (!toEdge) return a;
    const e = ctx.host.extent(a.sheet);
    const r2 = a.r2 >= MAX_ROWS - 1 ? Math.max(a.r1, Math.min(a.r2, e.rows - 1)) : a.r2;
    const c2 = a.c2 >= MAX_COLS - 1 ? Math.max(a.c1, Math.min(a.c2, e.cols - 1)) : a.c2;
    return r2 === a.r2 && c2 === a.c2 ? a : { ...a, r2, c2 };
}

/** Which ends of a range TRIMRANGE and trim references drop blank rows or columns from. */
export type TrimEnds = "none" | "start" | "end" | "both";

/** An area without its blank outer rows and columns, as TRIMRANGE trims it. */
export function trimArea(area: Area, rows: TrimEnds, cols: TrimEnds, ctx: Context): Area {
    const a = clipArea(area, ctx);
    let top = Infinity;
    let bottom = -1;
    let left = Infinity;
    let right = -1;
    for (let r = a.r1; r <= a.r2; r++) {
        for (let c = a.c1; c <= a.c2; c++) {
            const v = ctx.host.cell(a.sheet, r, c);
            if (v === null) continue;
            top = Math.min(top, r);
            bottom = Math.max(bottom, r);
            left = Math.min(left, c);
            right = Math.max(right, c);
        }
    }
    if (bottom < 0) throw ERR.REF;
    const start = (ends: TrimEnds) => ends === "start" || ends === "both";
    const end = (ends: TrimEnds) => ends === "end" || ends === "both";
    return {
        sheet: a.sheet,
        r1: start(rows) ? top : a.r1,
        r2: end(rows) ? bottom : a.r2,
        c1: start(cols) ? left : a.c1,
        c2: end(cols) ? right : a.c2,
    };
}

const CACHE_MIN = 32;

export function areaGrid(area: Area, ctx: Context): Grid2D {
    const a = clipArea(area, ctx);
    if ((a.r2 - a.r1 + 1) * (a.c2 - a.c1 + 1) >= CACHE_MIN) return ctx.host.range(a);
    return {
        height: a.r2 - a.r1 + 1,
        width: a.c2 - a.c1 + 1,
        get: (r, c) => ctx.host.cell(a.sheet, a.r1 + r, a.c1 + c),
    };
}

export function asGrid(v: Arg, ctx: Context): Grid2D {
    if (v instanceof RefValue) {
        const a = v.single;
        if (!a) throw ERR.VALUE;
        return areaGrid(a, ctx);
    }
    if (v instanceof ArrayValue) return v;
    if (v instanceof LambdaValue) throw ERR.CALC;
    if (v instanceof CellError) throw v;
    const s = v ?? null;
    return { height: 1, width: 1, get: () => s };
}

export function materialize(g: Grid2D): ArrayValue {
    if (g instanceof ArrayValue) return g;
    const rows: Scalar[][] = [];
    for (let r = 0; r < g.height; r++) {
        const row: Scalar[] = [];
        for (let c = 0; c < g.width; c++) row.push(g.get(r, c));
        rows.push(row);
    }
    return new ArrayValue(rows);
}

export const toArray = (v: Arg, ctx: Context): ArrayValue => materialize(asGrid(v, ctx));

/** A single value: the cell of a one-cell reference, or the top-left of an array. */
export function scalarOf(v: Arg, ctx: Context): Scalar {
    if (v === undefined) return null;
    if (v instanceof RefValue) {
        const a = v.single;
        if (!a) throw ERR.VALUE;
        if (a.r1 !== a.r2 || a.c1 !== a.c2) return intersect(a, ctx);
        return ctx.host.cell(a.sheet, a.r1, a.c1);
    }
    if (v instanceof ArrayValue) return v.get(0, 0);
    if (v instanceof LambdaValue) throw ERR.CALC;
    return v;
}

/** Implicit intersection of a range with the formula's own row or column. */
export function intersect(a: Area, ctx: Context): Scalar {
    if (a.c1 === a.c2 && ctx.row >= a.r1 && ctx.row <= a.r2 && a.sheet === ctx.sheet) {
        return ctx.host.cell(a.sheet, ctx.row, a.c1);
    }
    if (a.r1 === a.r2 && ctx.col >= a.c1 && ctx.col <= a.c2 && a.sheet === ctx.sheet) {
        return ctx.host.cell(a.sheet, a.r1, ctx.col);
    }
    if (a.r1 === a.r2 && a.c1 === a.c2) return ctx.host.cell(a.sheet, a.r1, a.c1);
    throw ERR.VALUE;
}

/** Visits every value; `direct` is true for values typed as arguments rather than read from cells. */
export function eachValue(v: Arg, ctx: Context, fn: (s: Scalar, direct: boolean) => void): void {
    if (v === undefined) return;
    if (v instanceof RefValue) {
        for (const area of v.areas) {
            const g = areaGrid(area, ctx);
            for (let r = 0; r < g.height; r++) {
                for (let c = 0; c < g.width; c++) fn(g.get(r, c), false);
            }
        }
        return;
    }
    if (v instanceof ArrayValue) {
        for (const row of v.rows) for (const s of row) fn(s, false);
        return;
    }
    if (v instanceof LambdaValue) throw ERR.CALC;
    fn(v, true);
}

/**
 * Numbers for SUM-style functions: from cells and arrays only numbers count, while typed
 * arguments are coerced (TRUE is 1, "5" is 5, "x" is #VALUE!). Errors anywhere propagate.
 */
export function numbersOf(args: readonly Arg[], ctx: Context): number[] {
    const out: number[] = [];
    for (const a of args) {
        eachValue(a, ctx, (s, direct) => {
            if (s instanceof CellError) throw s;
            if (typeof s === "number") out.push(s);
            else if (direct && s !== null) out.push(toNumber(s));
        });
    }
    return out;
}

export function num(v: Arg, ctx: Context, fallback?: number): number {
    if (v === undefined) {
        if (fallback === undefined) throw ERR.VALUE;
        return fallback;
    }
    return toNumber(scalarOf(v, ctx));
}

export function text(v: Arg, ctx: Context, fallback?: string): string {
    if (v === undefined) {
        if (fallback === undefined) throw ERR.VALUE;
        return fallback;
    }
    return toText(scalarOf(v, ctx));
}

export function int(v: Arg, ctx: Context, fallback?: number): number {
    return Math.trunc(num(v, ctx, fallback));
}

/** Flattens values row by row. */
export function flatten(v: Arg, ctx: Context): Scalar[] {
    const out: Scalar[] = [];
    eachValue(v, ctx, (s) => out.push(s));
    return out;
}

export function checkNumber(n: number): number {
    if (Number.isNaN(n) || !Number.isFinite(n)) throw ERR.NUM;
    return n;
}

export function column(values: Scalar[]): ArrayValue {
    return new ArrayValue(values.map((v) => [v]));
}
