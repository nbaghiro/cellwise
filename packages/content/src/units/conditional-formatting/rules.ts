// The actions a learner takes to add, replace or clear a conditional formatting rule, shared by
// this unit's solutions. Rules come from the Format tab: a preset button reads the rule box, and a
// formula rule goes through the New rule dialog.
import type { CellStyle } from "@cellwise/exercises/formats/format";
import type { CellInput, ConditionalRule, SolutionAction } from "@cellwise/exercises";

/** Format tab buttons by rule, as RIBBON.action's value names them. */
export const RULE_BUTTONS = {
    greater: "cf",
    less: "cfless",
    equal: "cfequal",
    text: "cftext",
    top: "cftop",
    bottom: "cfbottom",
    above: "cfabove",
    below: "cfbelow",
    duplicate: "cfdupes",
    date: "cfdate",
    bars: "cfbar",
    scale: "cfscale",
    icons: "cficons",
    clear: "cfclear",
    newRule: "cfnew",
} as const;

export type RuleButton = keyof typeof RULE_BUTTONS;

/** The New rule dialog's formula box and OK button. */
export const RULE_DIALOG = { formula: "cf-rule-formula", ok: "cf-rule-ok" } as const;

const formatTab: SolutionAction = {
    do: "click",
    testid: "ribbon-tab",
    attr: "data-value",
    value: "Format",
};

const press = (button: RuleButton): SolutionAction => ({
    do: "click",
    testid: "ribbon-action",
    attr: "data-value",
    value: RULE_BUTTONS[button],
});

/** Select the range, open the Format tab, type the rule's value if it has one and add the rule. */
export function addRule(range: string, button: RuleButton, value?: string): SolutionAction[] {
    return [
        { do: "select", range },
        formatTab,
        ...(value === undefined
            ? []
            : [
                  { do: "click", testid: "ribbon-threshold" } as const,
                  { do: "type", text: value } as const,
              ]),
        press(button),
    ];
}

/** Select the range and add a rule that colours each cell where the formula is TRUE. */
export function addFormulaRule(range: string, formula: string): SolutionAction[] {
    return [
        { do: "select", range },
        formatTab,
        press("newRule"),
        { do: "click", testid: RULE_DIALOG.formula },
        { do: "type", text: formula },
        { do: "click", testid: RULE_DIALOG.ok },
    ];
}

/** Select the range and clear every rule from it. */
export function clearRules(range: string): SolutionAction[] {
    return [{ do: "select", range }, formatTab, press("clear")];
}

/** Every address in a single-column range such as ("D", 2, 13). */
export function column(letter: string, from: number, to: number): string[] {
    return Array.from({ length: to - from + 1 }, (_, i) => `${letter}${String(from + i)}`);
}

/** Rows of values as cells, from column A and the given row down. */
export function rowsAt(
    rows: readonly (readonly CellInput[])[],
    first = 2,
): Record<string, CellInput> {
    const out: Record<string, CellInput> = {};
    rows.forEach((row, i) => {
        row.forEach((value, c) => {
            out[`${String.fromCharCode(65 + c)}${String(first + i)}`] = value;
        });
    });
    return out;
}

/** The same style on every cell, for a format step's target. */
export function styleAll(cells: readonly string[], style: CellStyle): Record<string, CellStyle> {
    return Object.fromEntries(cells.map((addr) => [addr, style]));
}

/** A rule on the first sheet, for a step's target or a starting workbook. */
export const rule = (r: Omit<ConditionalRule, "sheet">, sheet = "Sheet1"): ConditionalRule => ({
    sheet,
    ...r,
});
