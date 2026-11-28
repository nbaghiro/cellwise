import type { Context } from "../context";
import type { Arg } from "../helpers";
import type { Value } from "../values";

/**
 * How an argument is passed. `s`: a single value, lifted over arrays so the function runs once per
 * element, with errors returned before the call. `e`: the same, but errors reach the function.
 * `r`: the raw value (a reference, an array or a single value), never lifted.
 */
export type ArgKind = "s" | "e" | "r";

export interface FnSpec {
    min: number;
    max: number;
    kindAt(i: number): ArgKind;
    /**
     * Whether an empty argument, as in `ROUND(2.5,)`, is a blank value (0, "" or FALSE) or counts
     * as omitted so the function uses its default. Excel's older functions read it as blank (so
     * `VLOOKUP(x,t,2,)` is an exact match); the dynamic array functions read an empty optional
     * argument as omitted (so `SEQUENCE(3,,10)` has one column).
     */
    emptyIsBlank(i: number): boolean;
    /** Whether a built-in function's bare name, such as SUM, is passed to it as a LAMBDA. */
    takesLambda: boolean;
    volatile: boolean;
    call(args: Arg[], ctx: Context): Value;
}

export type FnTable = Record<string, FnSpec>;

export const MANY = 255;

/** One kind per argument with the last repeating; a trailing "+" repeats the last two as a pair. */
function kindsFrom(spec: string): (i: number) => ArgKind {
    const pair = spec.endsWith("+");
    const ks = (pair ? spec.slice(0, -1) : spec).split("") as ArgKind[];
    const n = ks.length;
    return (i) => {
        if (i < n) return ks[i] ?? "s";
        const k = pair ? ks[n - 2 + ((i - n) % 2)] : ks[n - 1];
        return k ?? "s";
    };
}

export function def(
    min: number,
    max: number,
    call: (args: Arg[], ctx: Context) => Value,
    kinds = "s",
    volatile = false,
): FnSpec {
    return {
        min,
        max,
        call,
        kindAt: kindsFrom(kinds),
        emptyIsBlank: () => true,
        takesLambda: false,
        volatile,
    };
}

/** The same functions, reading an empty optional argument as omitted. */
export function omittedWhenEmpty(fns: FnTable, only?: readonly string[]): FnTable {
    const out: FnTable = {};
    for (const [name, spec] of Object.entries(fns)) {
        if (only && !only.includes(name)) continue;
        out[name] = { ...spec, emptyIsBlank: (i) => i < spec.min };
    }
    return out;
}

/** The same function, taking built-in functions by bare name where it expects a LAMBDA. */
export function takingLambda(spec: FnSpec): FnSpec {
    return { ...spec, takesLambda: true };
}
