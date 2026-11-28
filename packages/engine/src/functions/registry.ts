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
    volatile: boolean;
    call(args: Arg[], ctx: Context): Value;
}

export type FnTable = Record<string, FnSpec>;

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
    return { min, max, call, kindAt: kindsFrom(kinds), volatile };
}

export const MANY = 255;
