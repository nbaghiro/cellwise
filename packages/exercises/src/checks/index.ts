// Every declarative check, and evaluateCheck, which runs one against a sheet.
import { checkConditional } from "./conditional";
import { checkFormat } from "./format";
import { checkFormula } from "./formula";
import { checkName, checkTable } from "./names";
import { checkFilter, checkRows, checkSort } from "./order";
import { checkChart, checkFreeze, checkPageSetup, checkProtection } from "./sheet-state";
import type { Check, CheckContext, CheckResult } from "./types";
import { checkValidation } from "./validation";
import { checkValue } from "./value";

export function evaluateCheck(check: Check, ctx: CheckContext): CheckResult {
    switch (check.kind) {
        case "value":
            return checkValue(check, ctx);
        case "formula":
            return checkFormula(check, ctx);
        case "format":
            return checkFormat(check, ctx);
        case "validation":
            return checkValidation(check, ctx);
        case "sort":
            return checkSort(check, ctx);
        case "filter":
            return checkFilter(check, ctx);
        case "rows":
            return checkRows(check, ctx);
        case "name":
            return checkName(check, ctx);
        case "table":
            return checkTable(check, ctx);
        case "protection":
            return checkProtection(check, ctx);
        case "pageSetup":
            return checkPageSetup(check, ctx);
        case "conditional":
            return checkConditional(check, ctx);
        case "freeze":
            return checkFreeze(check, ctx);
        case "chart":
            return checkChart(check, ctx);
    }
}

/** Cells whose checks require a formula, so a typed-in answer must fail there. */
export function formulaCells(checks: readonly Check[]): string[] {
    return checks.flatMap((c) =>
        (c.kind === "value" && c.formula) || c.kind === "formula" ? [c.cells] : [],
    );
}

export { DATE_PERIODS, datePeriod, highlighted, ruleLooks } from "./conditional";
export type { DatePeriod, RuleLook } from "./conditional";
export { normalizeRef } from "./names";
export { compareCells, passesFilter } from "./order";
export { isCellLocked, isProtected } from "./sheet-state";
export { allows, listItems, ruleFor } from "./validation";
export { expectedValues } from "./value";
export type * from "./types";
