import { toBool, toNumber } from "../coerce";
import type { Context } from "../context";
import { type Arg, eachValue, scalarOf } from "../helpers";
import { ArrayValue, CellError, ERR, ERROR_TYPE, LambdaValue, RefValue } from "../values";
import { def, type FnTable, MANY } from "./registry";

function logicals(args: readonly Arg[], ctx: Context): boolean[] {
    const out: boolean[] = [];
    for (const a of args) {
        eachValue(a, ctx, (s, direct) => {
            if (s instanceof CellError) throw s;
            if (typeof s === "boolean" || typeof s === "number") out.push(toBool(s));
            else if (direct && typeof s === "string") out.push(toBool(s));
        });
    }
    if (!out.length) throw ERR.VALUE;
    return out;
}

function parity(odd: boolean) {
    return def(1, 1, ([v], ctx) => {
        const n = Math.trunc(toNumber(scalarOf(v, ctx)));
        return Math.abs(n % 2) === (odd ? 1 : 0);
    });
}

export const INFO_FNS: FnTable = {
    AND: def(1, MANY, (a, ctx) => logicals(a, ctx).every(Boolean), "r"),
    OR: def(1, MANY, (a, ctx) => logicals(a, ctx).some(Boolean), "r"),
    XOR: def(1, MANY, (a, ctx) => logicals(a, ctx).filter(Boolean).length % 2 === 1, "r"),
    NOT: def(1, 1, ([v], ctx) => !toBool(scalarOf(v, ctx))),
    TRUE: def(0, 0, () => true),
    FALSE: def(0, 0, () => false),
    ISBLANK: def(1, 1, ([v]) => v === null, "e"),
    ISNUMBER: def(1, 1, ([v]) => typeof v === "number", "e"),
    ISTEXT: def(1, 1, ([v]) => typeof v === "string", "e"),
    ISNONTEXT: def(1, 1, ([v]) => typeof v !== "string", "e"),
    ISLOGICAL: def(1, 1, ([v]) => typeof v === "boolean", "e"),
    ISERROR: def(1, 1, ([v]) => v instanceof CellError, "e"),
    ISERR: def(1, 1, ([v]) => v instanceof CellError && v !== ERR.NA, "e"),
    ISNA: def(1, 1, ([v]) => v === ERR.NA, "e"),
    ISEVEN: parity(false),
    ISODD: parity(true),
    ISREF: def(1, 1, ([v]) => v instanceof RefValue, "r"),
    ISFORMULA: def(
        1,
        1,
        ([v], ctx) => {
            if (!(v instanceof RefValue) || !v.single) throw ERR.VALUE;
            const a = v.single;
            return ctx.host.formula(a.sheet, a.r1, a.c1) !== null;
        },
        "r",
    ),
    FORMULATEXT: def(
        1,
        1,
        ([v], ctx) => {
            if (!(v instanceof RefValue) || !v.single) throw ERR.VALUE;
            const a = v.single;
            const f = ctx.host.formula(a.sheet, a.r1, a.c1);
            if (f === null) throw ERR.NA;
            return f;
        },
        "r",
    ),
    NA: def(0, 0, () => ERR.NA),
    TYPE: def(
        1,
        1,
        ([v], ctx) => {
            if (v instanceof ArrayValue) return 64;
            if (v instanceof LambdaValue) return 128;
            if (v instanceof RefValue) {
                const a = v.single;
                if (!a) return 16;
                if (a.r1 !== a.r2 || a.c1 !== a.c2) return 64;
            }
            const s = scalarOf(v, ctx);
            if (typeof s === "number" || s === null) return 1;
            if (typeof s === "string") return 2;
            if (typeof s === "boolean") return 4;
            return 16;
        },
        "r",
    ),
    "ERROR.TYPE": def(
        1,
        1,
        ([v]) => {
            if (v instanceof CellError) return ERROR_TYPE[v.code];
            throw ERR.NA;
        },
        "e",
    ),
    N: def(
        1,
        1,
        ([v]) => {
            if (typeof v === "number") return v;
            if (typeof v === "boolean") return v ? 1 : 0;
            if (v instanceof CellError) return v;
            return 0;
        },
        "e",
    ),
    SHEET: def(
        0,
        1,
        ([v], ctx) => {
            if (v === undefined) return ctx.sheet + 1;
            if (v instanceof RefValue && v.single) return v.single.sheet + 1;
            const id = ctx.host.sheetId(String(scalarOf(v, ctx)));
            if (id === undefined) throw ERR.NA;
            return id + 1;
        },
        "r",
    ),
    SHEETS: def(
        0,
        1,
        ([v], ctx) => {
            if (v instanceof RefValue) return v.areas.length;
            return ctx.host.sheetNames().length;
        },
        "r",
    ),
};
