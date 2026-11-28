import { compareScalars, parseNumberText } from "./coerce";
import { CellError, errorFromCode, type Scalar } from "./values";

export type Predicate = (v: Scalar) => boolean;

/** A regular expression for Excel wildcards: `*`, `?` and `~` to escape them. */
export function wildcardRegex(pattern: string, whole = true): RegExp {
    let re = "";
    for (let i = 0; i < pattern.length; i++) {
        const ch = pattern.charAt(i);
        if (ch === "~" && i + 1 < pattern.length && "*?~".includes(pattern.charAt(i + 1))) {
            re += "\\" + pattern.charAt(++i);
        } else if (ch === "*") re += "[\\s\\S]*";
        else if (ch === "?") re += "[\\s\\S]";
        else re += ch.replace(/[.+^${}()|[\]\\/-]/g, "\\$&");
    }
    return new RegExp(whole ? `^${re}$` : re, "i");
}

export const hasWildcards = (s: string) => /[*?~]/.test(s);

const OPS = ["<=", ">=", "<>", "<", ">", "="] as const;
type Op = (typeof OPS)[number];

function test(op: Op, cmp: number): boolean {
    switch (op) {
        case "=":
            return cmp === 0;
        case "<>":
            return cmp !== 0;
        case "<":
            return cmp < 0;
        case ">":
            return cmp > 0;
        case "<=":
            return cmp <= 0;
        case ">=":
            return cmp >= 0;
    }
}

/** The test a criterion such as `">="&G1`, `"*north*"` or `42` applies in SUMIFS and COUNTIF. */
export function criterion(c: Scalar): Predicate {
    if (c instanceof CellError) return (v) => v instanceof CellError && v.code === c.code;
    if (c === null) return (v) => v === null || v === "";
    if (typeof c === "number") {
        return (v) => {
            if (typeof v === "number") return compareScalars(v, c) === 0;
            if (typeof v === "string") return parseNumberText(v) === c;
            return false;
        };
    }
    if (typeof c === "boolean") return (v) => v === c;

    const op: Op = OPS.find((o) => c.startsWith(o)) ?? "=";
    const explicit = c.startsWith(op);
    const rhs = explicit ? c.slice(op.length) : c;

    if (rhs === "") {
        if (op === "=") return explicit ? (v) => v === null : (v) => v === null || v === "";
        if (op === "<>") return (v) => v !== null && v !== "";
        return () => false;
    }

    const n = parseNumberText(rhs);
    if (n !== null) {
        return (v) => {
            let x: number | null = null;
            if (typeof v === "number") x = v;
            else if (typeof v === "string" && op === "=") x = parseNumberText(v);
            if (x === null) return op === "<>";
            return test(op, compareScalars(x, n));
        };
    }

    const upper = rhs.toUpperCase();
    if (upper === "TRUE" || upper === "FALSE") {
        const b = upper === "TRUE";
        return (v) => (typeof v === "boolean" ? test(op, compareScalars(v, b)) : op === "<>");
    }

    const err = errorFromCode(rhs);
    if (err) {
        return (v) => {
            const same = v instanceof CellError && v.code === err.code;
            return op === "<>" ? !same : op === "=" ? same : false;
        };
    }

    if (op === "=" || op === "<>") {
        const want = op === "=";
        if (!hasWildcards(rhs)) {
            const lower = rhs.toLowerCase();
            return (v) => (typeof v === "string" ? (v.toLowerCase() === lower) === want : !want);
        }
        const re = wildcardRegex(rhs);
        return (v) => {
            if (typeof v !== "string") return !want;
            return re.test(v) === want;
        };
    }
    return (v) => typeof v === "string" && test(op, compareScalars(v, rhs));
}
