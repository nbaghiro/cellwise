import { compareScalars, toBool, toNumber, toText } from "./coerce";
import type { Context, EvalHost } from "./context";
import { FUNCTIONS } from "./functions";
import { power } from "./functions/math";
import type { FnSpec } from "./functions/registry";
import { type Arg, clipArea, intersect, materialize, areaGrid, trimArea } from "./helpers";
import type { Ast, BinOp, RefSpec } from "./parser";
import {
    type Area,
    ArrayValue,
    type Binding,
    CellError,
    ERR,
    LambdaValue,
    matrix,
    OMITTED,
    RefValue,
    type Scalar,
    type Scope,
    type Value,
} from "./values";

const EMPTY_SCOPE: Scope = new Map();
const MAX_DEPTH = 1024;

type Operand = Scalar | ArrayValue;

export class EvalContext implements Context {
    readonly host: EvalHost;
    readonly sheet: number;
    readonly row: number;
    readonly col: number;
    readonly scope: Scope;
    readonly depth: number;
    constructor(
        host: EvalHost,
        sheet: number,
        row: number,
        col: number,
        scope = EMPTY_SCOPE,
        depth = 0,
    ) {
        this.host = host;
        this.sheet = sheet;
        this.row = row;
        this.col = col;
        this.scope = scope;
        this.depth = depth;
    }
    with(scope: Scope): EvalContext {
        if (this.depth >= MAX_DEPTH) throw ERR.NUM;
        return new EvalContext(this.host, this.sheet, this.row, this.col, scope, this.depth + 1);
    }
    /** The context for a defined name: its own sheet, no local names, the same cell. */
    at(sheet: number): EvalContext {
        if (this.depth >= MAX_DEPTH) throw ERR.NUM;
        return new EvalContext(this.host, sheet, this.row, this.col, EMPTY_SCOPE, this.depth + 1);
    }
    apply(fn: LambdaValue, args: readonly Binding[]): Value {
        if (fn.native !== null) {
            const spec = FUNCTIONS[fn.native];
            if (!spec || args.length < spec.min || args.length > spec.max) return ERR.VALUE;
            const values = args.map((a) => (a === OMITTED ? undefined : a));
            try {
                return runSpec(spec, values, this);
            } catch (e) {
                if (e instanceof CellError) return e;
                throw e;
            }
        }
        if (args.length > fn.params.length || args.length < fn.required) return ERR.VALUE;
        const scope = new Map(fn.scope);
        fn.params.forEach((p, i) => scope.set(p, args[i] ?? OMITTED));
        return evaluate(fn.body, this.with(scope));
    }
    nameValue(name: string, sheet = this.sheet): Value | undefined {
        const def = this.host.name(name.toUpperCase(), sheet);
        return def ? evaluate(def.ast, this.at(def.sheet)) : undefined;
    }
}

/** Evaluates an expression; errors come back as values. */
export function evaluate(ast: Ast, ctx: EvalContext): Value {
    try {
        return ev(ast, ctx);
    } catch (e) {
        if (e instanceof CellError) return e;
        throw e;
    }
}

function refValue(spec: RefSpec, ctx: EvalContext): RefValue {
    let sheets: number[];
    if (spec.sheet === null) sheets = [ctx.sheet];
    else if (spec.sheetTo !== null) {
        sheets = ctx.host.sheetSpan(spec.sheet, spec.sheetTo) ?? [];
    } else {
        const id = ctx.host.sheetId(spec.sheet);
        sheets = id === undefined ? [] : [id];
    }
    if (!sheets.length) throw ERR.REF;
    const areas = sheets.map((sheet) => ({
        sheet,
        r1: spec.r1,
        c1: spec.c1,
        r2: spec.r2,
        c2: spec.c2,
    }));
    const trim = spec.trim;
    if (!trim) return new RefValue(areas);
    // What a trim reference covers changes with the data, so it can't be read ahead.
    ctx.host.markVolatile();
    return new RefValue(areas.map((a) => trimArea(a, trim, trim, ctx)));
}

/** A value ready for an operator: a single value or an array. */
export function operand(v: Value, ctx: Context): Operand {
    if (v instanceof RefValue) {
        const a = v.single;
        if (!a) throw ERR.VALUE;
        if (a.r1 === a.r2 && a.c1 === a.c2) return ctx.host.cell(a.sheet, a.r1, a.c1);
        return materialize(areaGrid(a, ctx));
    }
    if (v instanceof LambdaValue) throw ERR.CALC;
    if (v instanceof ArrayValue && v.height === 1 && v.width === 1) return v.get(0, 0);
    return v;
}

function operandOf(ast: Ast, ctx: EvalContext): Operand {
    try {
        return operand(ev(ast, ctx), ctx);
    } catch (e) {
        if (e instanceof CellError) return e;
        throw e;
    }
}

function guard(f: () => Scalar): Scalar {
    try {
        const v = f();
        if (typeof v === "number" && !Number.isFinite(v)) return ERR.NUM;
        return v;
    } catch (e) {
        if (e instanceof CellError) return e;
        throw e;
    }
}

function dims(vs: Operand[]): { h: number; w: number } | null {
    let h = 1;
    let w = 1;
    let any = false;
    for (const v of vs) {
        if (v instanceof ArrayValue) {
            any = true;
            h = Math.max(h, v.height);
            w = Math.max(w, v.width);
        }
    }
    return any ? { h, w } : null;
}

/** An element of a broadcast operand: single rows and columns repeat, anything else past its edge is #N/A. */
function pick(v: Operand, r: number, c: number): Scalar {
    if (!(v instanceof ArrayValue)) return v;
    const rr = v.height === 1 ? 0 : r;
    const cc = v.width === 1 ? 0 : c;
    if (rr >= v.height || cc >= v.width) return ERR.NA;
    return v.get(rr, cc);
}

function elementwise(vs: Operand[], f: (xs: Scalar[]) => Scalar): Operand {
    const d = dims(vs);
    if (!d) return guard(() => f(vs as Scalar[]));
    return matrix(d.h, d.w, (r, c) => {
        const xs = vs.map((v) => pick(v, r, c));
        return guard(() => f(xs));
    });
}

function binary(op: BinOp, a: Scalar, b: Scalar): Scalar {
    if (a instanceof CellError) return a;
    if (b instanceof CellError) return b;
    switch (op) {
        case "+":
            return toNumber(a) + toNumber(b);
        case "-":
            return toNumber(a) - toNumber(b);
        case "*":
            return toNumber(a) * toNumber(b);
        case "/": {
            const x = toNumber(a);
            const d = toNumber(b);
            if (d === 0) throw ERR.DIV0;
            return x / d;
        }
        case "^":
            return power(toNumber(a), toNumber(b));
        case "&":
            return toText(a) + toText(b);
        case "=":
            return compareScalars(a, b) === 0;
        case "<>":
            return compareScalars(a, b) !== 0;
        case "<":
            return compareScalars(a, b) < 0;
        case ">":
            return compareScalars(a, b) > 0;
        case "<=":
            return compareScalars(a, b) <= 0;
        case ">=":
            return compareScalars(a, b) >= 0;
    }
}

function ev(ast: Ast, ctx: EvalContext): Value {
    switch (ast.t) {
        case "num":
        case "str":
        case "bool":
        case "err":
            return ast.v;
        case "missing":
            return null;
        case "array":
            return new ArrayValue(ast.rows);
        case "ref":
            return refValue(ast.ref, ctx);
        case "spill": {
            const r = refValue(ast.ref, ctx).single;
            if (!r) throw ERR.REF;
            const area = ctx.host.spillArea(r.sheet, r.r1, r.c1);
            if (area instanceof CellError) throw area;
            return new RefValue([area]);
        }
        case "range": {
            const l = ev(ast.l, ctx);
            const r = ev(ast.r, ctx);
            if (l instanceof CellError) return l;
            if (r instanceof CellError) return r;
            if (!(l instanceof RefValue) || !(r instanceof RefValue)) throw ERR.VALUE;
            const a = l.single;
            const b = r.single;
            if (!a || !b) throw ERR.VALUE;
            if (a.sheet !== b.sheet) throw ERR.VALUE;
            const area: Area = {
                sheet: a.sheet,
                r1: Math.min(a.r1, b.r1),
                c1: Math.min(a.c1, b.c1),
                r2: Math.max(a.r2, b.r2),
                c2: Math.max(a.c2, b.c2),
            };
            return new RefValue([area]);
        }
        case "isect": {
            const l = ev(ast.l, ctx);
            const r = ev(ast.r, ctx);
            if (l instanceof CellError) return l;
            if (r instanceof CellError) return r;
            if (!(l instanceof RefValue) || !(r instanceof RefValue)) throw ERR.VALUE;
            const areas: Area[] = [];
            for (const a of l.areas) {
                for (const b of r.areas) {
                    const c = overlap(a, b);
                    if (c) areas.push(c);
                }
            }
            if (!areas.length) throw ERR.NULL;
            return new RefValue(areas);
        }
        case "union": {
            const areas: Area[] = [];
            for (const item of ast.items) {
                const v = ev(item, ctx);
                if (v instanceof CellError) return v;
                if (!(v instanceof RefValue)) throw ERR.VALUE;
                areas.push(...v.areas);
            }
            if (areas.some((a) => a.sheet !== areas[0]?.sheet)) throw ERR.VALUE;
            return new RefValue(areas);
        }
        case "name": {
            if (ast.sheet !== undefined) {
                const id = ctx.host.sheetId(ast.sheet);
                if (id === undefined) throw ERR.REF;
                const def = ctx.host.name(ast.name, id);
                if (!def) throw ERR.NAME;
                return ev(def.ast, ctx.at(def.sheet));
            }
            const bound = ctx.scope.get(ast.name);
            if (bound === OMITTED) return null;
            if (bound !== undefined) return bound;
            const def = ctx.host.name(ast.name, ctx.sheet);
            if (def) return ev(def.ast, ctx.at(def.sheet));
            const table = ctx.host.structured(ast.name, "[]", ctx.sheet, ctx.row, ctx.col);
            if (table instanceof CellError) throw ERR.NAME;
            return table;
        }
        case "struct":
            return ctx.host.structured(ast.table, ast.spec, ctx.sheet, ctx.row, ctx.col);
        case "un": {
            if (ast.op === "@") {
                const v = ev(ast.e, ctx);
                if (v instanceof RefValue) {
                    const a = v.single;
                    if (!a) throw ERR.VALUE;
                    return intersect(clipArea(a, ctx), ctx);
                }
                if (v instanceof ArrayValue) return v.get(0, 0);
                return v;
            }
            const x = operandOf(ast.e, ctx);
            if (ast.op === "+") return x;
            return elementwise([x], ([a = null]) => {
                if (a instanceof CellError) return a;
                return -toNumber(a);
            });
        }
        case "pct":
            return elementwise([operandOf(ast.e, ctx)], ([a = null]) => {
                if (a instanceof CellError) return a;
                return toNumber(a) / 100;
            });
        case "bin": {
            const l = operandOf(ast.l, ctx);
            const r = operandOf(ast.r, ctx);
            return elementwise([l, r], ([a = null, b = null]) => binary(ast.op, a, b));
        }
        case "invoke": {
            const fn = ev(ast.fn, ctx);
            if (!(fn instanceof LambdaValue)) throw ERR.VALUE;
            return ctx.apply(fn, lambdaArgs(ast.args, ctx));
        }
        case "call":
            return call(ast.name, ast.args, ctx);
    }
}

function overlap(a: Area, b: Area): Area | null {
    if (a.sheet !== b.sheet) return null;
    const r1 = Math.max(a.r1, b.r1);
    const c1 = Math.max(a.c1, b.c1);
    const r2 = Math.min(a.r2, b.r2);
    const c2 = Math.min(a.c2, b.c2);
    return r1 > r2 || c1 > c2 ? null : { sheet: a.sheet, r1, c1, r2, c2 };
}

function lambdaArgs(args: readonly Ast[], ctx: EvalContext): Binding[] {
    return args.map((a) => (a.t === "missing" ? OMITTED : evaluate(a, ctx)));
}

function truth(v: Scalar): boolean {
    if (v instanceof CellError) throw v;
    return toBool(v);
}

function call(name: string, args: Ast[], ctx: EvalContext): Value {
    switch (name) {
        case "IF":
            return ifForm(args, ctx);
        case "IFS": {
            if (args.length < 2 || args.length % 2) throw ERR.VALUE;
            for (let i = 0; i < args.length; i += 2) {
                const c = operandOf(args[i] ?? { t: "missing" }, ctx);
                if (c instanceof ArrayValue) throw ERR.VALUE;
                if (truth(c)) return ev(args[i + 1] ?? { t: "missing" }, ctx);
            }
            throw ERR.NA;
        }
        case "IFERROR":
        case "IFNA": {
            if (args.length !== 2) throw ERR.VALUE;
            const catches = (v: Scalar) =>
                v instanceof CellError && (name === "IFERROR" || v === ERR.NA);
            const v = operandOf(args[0] ?? { t: "missing" }, ctx);
            if (v instanceof ArrayValue) {
                const alt = operandOf(args[1] ?? { t: "missing" }, ctx);
                return elementwise([v, alt], ([x = null, y = null]) => (catches(x) ? y : x));
            }
            return catches(v) ? ev(args[1] ?? { t: "missing" }, ctx) : v;
        }
        case "CHOOSE": {
            if (args.length < 2) throw ERR.VALUE;
            const i = operandOf(args[0] ?? { t: "missing" }, ctx);
            const options = args.slice(1);
            if (i instanceof ArrayValue) {
                const vals = options.map((a) => operandOf(a, ctx));
                return elementwise([i, ...vals], ([k = null, ...xs]) => {
                    if (k instanceof CellError) return k;
                    const n = Math.trunc(toNumber(k));
                    if (n < 1 || n > xs.length) throw ERR.VALUE;
                    return xs[n - 1] ?? null;
                });
            }
            if (i instanceof CellError) return i;
            const n = Math.trunc(toNumber(i));
            const chosen = options[n - 1];
            if (n < 1 || !chosen) throw ERR.VALUE;
            return ev(chosen, ctx);
        }
        case "SWITCH": {
            if (args.length < 3) throw ERR.VALUE;
            const x = operandOf(args[0] ?? { t: "missing" }, ctx);
            if (x instanceof CellError) return x;
            if (x instanceof ArrayValue) throw ERR.VALUE;
            const rest = args.slice(1);
            for (let i = 0; i + 1 < rest.length; i += 2) {
                const v = operandOf(rest[i] ?? { t: "missing" }, ctx);
                if (v instanceof CellError) return v;
                if (!(v instanceof ArrayValue) && compareScalars(x, v) === 0) {
                    return ev(rest[i + 1] ?? { t: "missing" }, ctx);
                }
            }
            const fallback = rest.length % 2 === 1 ? rest.at(-1) : undefined;
            if (fallback) return ev(fallback, ctx);
            throw ERR.NA;
        }
        case "LET": {
            if (args.length < 3 || args.length % 2 === 0) throw ERR.VALUE;
            const scope = new Map(ctx.scope);
            let inner = ctx.with(scope);
            for (let i = 0; i + 1 < args.length; i += 2) {
                const n = args[i];
                if (n?.t !== "name") throw ERR.NAME;
                scope.set(n.name, evaluate(args[i + 1] ?? { t: "missing" }, inner));
                inner = ctx.with(new Map(scope));
            }
            return ev(args.at(-1) ?? { t: "missing" }, inner);
        }
        case "LAMBDA":
            return lambda(args, ctx);
        case "ISOMITTED": {
            if (args.length !== 1) throw ERR.VALUE;
            const a = args[0];
            return a?.t === "name" && ctx.scope.get(a.name) === OMITTED;
        }
    }
    const bound = ctx.scope.get(name);
    if (bound instanceof LambdaValue) return ctx.apply(bound, lambdaArgs(args, ctx));
    const spec = FUNCTIONS[name];
    if (spec) return callSpec(spec, args, ctx);
    const named = ctx.host.name(name, ctx.sheet);
    if (named) {
        const fn = ev(named.ast, ctx.at(named.sheet));
        if (fn instanceof LambdaValue) return ctx.apply(fn, lambdaArgs(args, ctx));
    }
    throw ERR.NAME;
}

const OPTIONAL_PARAM = /^\[([A-Za-z_\\À-￿][\w.\\À-￿]*)\]$/;

/** `LAMBDA(x,[y],body)`: parameters in brackets are optional and must come last. */
function lambda(args: Ast[], ctx: EvalContext): LambdaValue {
    if (args.length < 1) throw ERR.VALUE;
    const params: string[] = [];
    let required = 0;
    for (const a of args.slice(0, -1)) {
        const optional = a.t === "struct" && a.table === null ? OPTIONAL_PARAM.exec(a.spec) : null;
        if (a.t === "name" && required === params.length) {
            params.push(a.name);
            required++;
        } else if (optional?.[1]) params.push(optional[1].toUpperCase());
        else throw ERR.VALUE;
        if (params.indexOf(params.at(-1) ?? "") !== params.length - 1) throw ERR.VALUE;
    }
    return new LambdaValue(params, args.at(-1) ?? { t: "missing" }, ctx.scope, required);
}

function ifForm(args: Ast[], ctx: EvalContext): Value {
    if (args.length < 1 || args.length > 3) throw ERR.VALUE;
    const branch = (i: number): Ast | null => {
        const a = args[i];
        if (a === undefined) return null;
        return a.t === "missing" ? { t: "num", v: 0 } : a;
    };
    const c = operandOf(args[0] ?? { t: "missing" }, ctx);
    if (c instanceof ArrayValue) {
        const t = branch(1);
        const f = branch(2);
        const tv: Operand = t ? operandOf(t, ctx) : 0;
        const fv: Operand = f ? operandOf(f, ctx) : false;
        return elementwise([c, tv, fv], ([x = null, y = null, z = null]) => (truth(x) ? y : z));
    }
    if (truth(c)) {
        const t = branch(1);
        return t ? ev(t, ctx) : 0;
    }
    const f = branch(2);
    return f ? ev(f, ctx) : false;
}

function isMulti(v: Value): boolean {
    if (v instanceof ArrayValue) return v.height > 1 || v.width > 1;
    if (v instanceof RefValue) {
        const a = v.single;
        return !a || a.r1 !== a.r2 || a.c1 !== a.c2;
    }
    return false;
}

function callSpec(spec: FnSpec, asts: Ast[], ctx: EvalContext): Value {
    if (asts.length < spec.min || asts.length > spec.max) throw ERR.VALUE;
    const args: Arg[] = asts.map((a, i) => {
        if (a.t === "missing") return spec.emptyIsBlank(i) ? null : undefined;
        return (spec.takesLambda ? eta(a, ctx) : null) ?? evaluate(a, ctx);
    });
    return runSpec(spec, args, ctx);
}

/** A built-in function named without brackets, as in `BYROW(A1:C3,SUM)`, as a LAMBDA. */
function eta(a: Ast, ctx: EvalContext): LambdaValue | null {
    const spec = a.t === "name" && a.sheet === undefined ? FUNCTIONS[a.name] : undefined;
    if (a.t !== "name" || !spec) return null;
    if (ctx.scope.has(a.name) || ctx.host.name(a.name, ctx.sheet)) return null;
    return new LambdaValue([], a, EMPTY_SCOPE, spec.min, a.name);
}

/** Calls a built-in function on calculated arguments, lifting it over arrays where it takes single values. */
function runSpec(spec: FnSpec, args: Arg[], ctx: EvalContext): Value {
    if (spec.volatile) ctx.host.markVolatile();
    const lifted: (Operand | undefined)[] = [];
    let lift = false;
    for (let i = 0; i < args.length; i++) {
        const kind = spec.kindAt(i);
        const a = args[i];
        if (kind === "r" || a === undefined) continue;
        if (a instanceof LambdaValue) {
            args[i] = ERR.VALUE;
            continue;
        }
        if (isMulti(a)) {
            lift = true;
            lifted[i] = operand(a, ctx);
        } else args[i] = operand(a, ctx);
    }
    const run = (xs: Arg[]): Value => {
        for (let i = 0; i < xs.length; i++) {
            const x = xs[i];
            if (spec.kindAt(i) === "s" && x instanceof CellError) return x;
        }
        try {
            return spec.call(xs, ctx);
        } catch (e) {
            if (e instanceof CellError) return e;
            throw e;
        }
    };
    if (!lift) return run(args);
    const parts = lifted.filter((x): x is Operand => x !== undefined);
    const d = dims(parts) ?? { h: 1, w: 1 };
    return matrix(d.h, d.w, (r, c) => {
        const xs = args.map((a, i) => {
            const l = lifted[i];
            return l === undefined ? a : pick(l, r, c);
        });
        const out = run(xs);
        try {
            const o = operand(out, ctx);
            return o instanceof ArrayValue ? o.get(0, 0) : o;
        } catch (e) {
            if (e instanceof CellError) return e;
            throw e;
        }
    });
}
