import { aggregateCases } from "./tables/aggregates";
import { coercionCases } from "./tables/coercion";
import { conditionalCases } from "./tables/conditional";
import { dateCases } from "./tables/dates";
import { dynamicCases } from "./tables/dynamic";
import { errorCases } from "./tables/errors";
import { financialCases } from "./tables/financial";
import { implicitCases } from "./tables/implicit";
import { letLambdaCases } from "./tables/let-lambda";
import { logicalCases } from "./tables/logical";
import { lookupCases } from "./tables/lookups";
import { mathCases } from "./tables/math";
import { nameCases } from "./tables/names";
import { operatorCases } from "./tables/operators";
import { referenceCases } from "./tables/references";
import { sheetCases } from "./tables/sheets";
import { textCases } from "./tables/text";
import type { ConformanceCase } from "./types";

export type * from "./types";
export { runAll, runCase, setupFor, splitTarget } from "./run";
export type { CaseResult, Mismatch } from "./run";

export const cases: readonly ConformanceCase[] = [
    ...aggregateCases,
    ...conditionalCases,
    ...logicalCases,
    ...lookupCases,
    ...textCases,
    ...dateCases,
    ...financialCases,
    ...mathCases,
    ...operatorCases,
    ...coercionCases,
    ...errorCases,
    ...referenceCases,
    ...sheetCases,
    ...nameCases,
    ...dynamicCases,
    ...letLambdaCases,
    ...implicitCases,
];
