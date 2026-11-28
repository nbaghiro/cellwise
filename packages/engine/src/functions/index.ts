import { ARRAY_FNS } from "./arrays";
import { CONDITIONAL } from "./conditional";
import { DATE_FNS } from "./date";
import { FINANCIAL } from "./financial";
import { INFO_FNS } from "./info";
import { LOOKUP_FNS } from "./lookup";
import { MATH } from "./math";
import type { FnTable } from "./registry";
import { STATS } from "./stats";
import { TEXT_FNS } from "./text";

export const FUNCTIONS: FnTable = {
    ...MATH,
    ...STATS,
    ...CONDITIONAL,
    ...INFO_FNS,
    ...TEXT_FNS,
    ...DATE_FNS,
    ...FINANCIAL,
    ...LOOKUP_FNS,
    ...ARRAY_FNS,
};

/** Functions the evaluator handles itself because they choose which arguments to calculate. */
export const SPECIAL_FORMS = [
    "IF",
    "IFS",
    "IFERROR",
    "IFNA",
    "CHOOSE",
    "SWITCH",
    "LET",
    "LAMBDA",
    "ISOMITTED",
] as const;

export function functionNames(): string[] {
    return [...Object.keys(FUNCTIONS), ...SPECIAL_FORMS].sort();
}
