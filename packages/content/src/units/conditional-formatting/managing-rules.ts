import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, clearRules, column, rowsAt, rule } from "./rules";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;

const ORDERS: readonly (readonly [string, string, number, number, string])[] = [
    ["SO-3101", "Ana", 1450, 0.34, "On time"],
    ["SO-3102", "Ben", 620, 0.22, "Late"],
    ["SO-3103", "Chen", 2380, 0.31, "On time"],
    ["SO-3104", "Dee", 410, 0.27, "On time"],
    ["SO-3105", "Ana", 980, 0.36, "Late"],
    ["SO-3106", "Eli", 1720, 0.24, "On time"],
    ["SO-3107", "Ben", 305, 0.29, "On time"],
    ["SO-3108", "Chen", 860, 0.33, "Late"],
    ["SO-3109", "Dee", 540, 0.26, "On time"],
    ["SO-3110", "Eli", 3150, 0.38, "On time"],
    ["SO-3111", "Ana", 1290, 0.23, "Late"],
    ["SO-3112", "Chen", 760, 0.32, "On time"],
];

/** A colleague's order sheet with three rules that don't do what they should. */
const REPORT: SheetSpec = {
    rows: 14,
    cols: 8,
    cells: {
        A1: "Order",
        B1: "Rep",
        C1: "Amount",
        D1: "Margin",
        E1: "Delivery",
        G1: "Margin target",
        H1: 0.3,
        ...rowsAt(ORDERS),
    },
    formats: {
        ...Object.fromEntries(column("C", 2, 13).map((a) => [a, cur])),
        ...Object.fromEntries(column("D", 2, 13).map((a) => [a, pct])),
        H1: pct,
    },
    features: {
        conditional: [
            rule({ range: "C2:C9", type: "cellIs", operator: "greater", values: [1000] }),
            rule({ range: "D2:D13", type: "cellIs", operator: "less", values: [0.3] }),
            rule({ range: "E2:E13", type: "text", operator: "contains", values: ["On time"] }),
        ],
    },
    widths: { C: 100, E: 100, G: 110 },
    locked: ["A1:G13"],
    headers: ["A1:E1", "G1"],
    start: "C2",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "C11",
        symptom:
            "Big orders near the bottom of the list never light up, like SO-3110 at $3,150.00.",
        checks: [
            {
                kind: "conditional",
                cells: "C2:C13",
                type: "cellIs",
                operator: "greater",
                values: [1000],
            },
        ],
        hint: "Compare the range the amount rule applies to with the rows that hold orders.",
        answer: "Clear the rule from `C2:C9`, then add Greater than 1000 to `C2:C13`.",
        why: "The rule applied to `C2:C9`, written before the last four orders were added. A rule only covers the cells in its range.",
    },
    {
        cell: "D2",
        symptom: "We changed the margin target in `H1`, but the same margins stay flagged.",
        checks: [
            {
                kind: "conditional",
                cells: "D2:D13",
                type: "cellIs",
                operator: "less",
                values: ["=$H$1"],
            },
        ],
        hint: "Read the margin rule's threshold. Is it a number or a cell?",
        answer: "Clear the rule from `D2:D13`, then add Less than with `=$H$1` in the rule box.",
        why: "The rule had 30% typed into it, so it never looked at `H1`. Reading the cell keeps the rule and the target in step.",
    },
    {
        cell: "E2",
        symptom:
            "The delivery column highlights the orders that arrived on time instead of the late ones.",
        checks: [
            {
                kind: "conditional",
                cells: "E2:E13",
                type: "text",
                operator: "contains",
                values: ["Late"],
            },
        ],
        hint: "Read the text the delivery rule looks for.",
        answer: "Clear the rule from `E2:E13`, then add Text that contains Late.",
        why: "The rule looked for On time. Clearing it before adding the new one stops both rules colouring the column.",
    },
];

const fix: FixStep = {
    format: "fix",
    title: "Fix the order rules",
    task: "A colleague's order sheet has three highlight rules, and three problems were reported. Find each rule's mistake and fix it. The margin target is in `H1`.",
    sheet: REPORT,
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Every big order and late delivery is highlighted, and the margin rule follows the target in `H1`.",
    solution: [
        ...clearRules("C2:C9"),
        ...addRule("C2:C13", "greater", "1000"),
        ...clearRules("D2:D13"),
        ...addRule("D2:D13", "less", "=$H$1"),
        ...clearRules("E2:E13"),
        ...addRule("E2:E13", "text", "Late"),
    ],
};

export default defineExercise({
    slug: "managing-rules",
    title: "Managing rules",
    description: "Fix rules that cover the wrong cells or look for the wrong thing.",
    level: "stretch",
    minutes: 7,
    icon: "list-ordered",
    access: "pro",
    format: "fix",
    steps: [fix],
});
