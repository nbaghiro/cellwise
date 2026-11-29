// Fix the sheet: a workbook with planted problems and the symptoms a colleague reported. Each
// problem has its own checks, so it ticks off when its cell is right and keeps following the
// inputs. The step passes once every problem is fixed.
import type { Check } from "../checks/types";
import { defineFormat } from "../core/format";
import { replayRibbon } from "./exam-task";
import { runChecks } from "../core/runner";
import type { ExerciseSheet, SheetSpec } from "../core/sheet";
import type { Message, RichText } from "../core/text";
import { code } from "../core/text";
import type { StepBase } from "../core/types";

export interface FixIssue {
    /** The cell that holds the problem. */
    readonly cell: string;
    /** What was reported, as a colleague would put it. */
    readonly symptom: RichText;
    /** Pass when the problem is fixed. */
    readonly checks: readonly Check[];
    /** Why it broke, shown once it's fixed. */
    readonly why: RichText;
    /** The second hint: where to look. */
    readonly hint?: RichText;
    /** The third hint: the fix itself. */
    readonly answer?: RichText;
}

export interface FixStep extends StepBase {
    readonly issues: readonly FixIssue[];
    /** The detail under "All N problems fixed." */
    readonly done?: RichText;
}

export interface FixOutcome {
    readonly fixed: readonly boolean[];
    readonly open: readonly FixIssue[];
    readonly ok: boolean;
    readonly message: Message;
}

/** Which problems are fixed now, and what the footer says about it. */
export function fixOutcome(step: FixStep, sheet: ExerciseSheet): FixOutcome {
    const fixed = step.issues.map((issue) => runChecks(issue.checks, sheet).ok);
    const open = step.issues.filter((_, i) => !fixed[i]);
    const first = open[0];
    if (!first)
        return {
            fixed,
            open,
            ok: true,
            message: {
                lead: `All ${String(fixed.length)} problems fixed.`,
                detail: step.done ?? "The totals are right and they follow the inputs.",
            },
        };
    return {
        fixed,
        open,
        ok: false,
        message: { lead: `${String(open.length)} still open.`, detail: first.symptom },
    };
}

/** The hint for a level: outline the cells, then name the first open one, then fix it. */
export function fixHint(step: FixStep, level: number, fixed: readonly boolean[]): Message {
    const rules = step.issues.some((issue) => issue.checks.some((c) => c.kind === "conditional"));
    if (level <= 1)
        return {
            lead: "The cells with problems are outlined.",
            detail: rules
                ? "Select one and compare its rule with the problem in the list."
                : "Select one and read its formula in the formula bar.",
        };
    const issue = step.issues.find((_, i) => !fixed[i]);
    if (!issue) return { lead: "Every problem is fixed.", detail: "Press Check." };
    if (level === 2)
        return { lead: `Start with ${code(issue.cell)}.`, detail: issue.hint ?? issue.symptom };
    return { lead: `${code(issue.cell)}:`, detail: issue.answer ?? issue.why };
}

const R = (row: number) => String(row);
const currency = { number: "currency" } as const;

const ORDER_SHEET: SheetSpec = {
    rows: 9,
    cols: 8,
    widths: { A: 64, E: 76, F: 84, G: 64, H: 70 },
    cells: {
        A1: "SKU",
        B1: "Qty",
        C1: "Price",
        D1: "Subtotal",
        E1: "Tax",
        F1: "Shipping",
        G1: "Tax rate",
        H1: 0.08,
        G3: "SKU",
        H3: "Price",
        G4: 104,
        H4: 2.75,
        G5: 101,
        H5: 4.5,
        G6: 103,
        H6: 8,
        G7: 102,
        H7: 1.2,
        G8: 105,
        H8: 3.1,
        A2: 101,
        A3: 102,
        A4: 103,
        A5: 104,
        A6: 105,
        B2: 12,
        B3: 40,
        B4: 3,
        B5: 20,
        B6: 15,
        C2: "=VLOOKUP(A2,$G$4:$H$8,2,FALSE)",
        C3: "=VLOOKUP(A3,$G$4:$H$8,2,FALSE)",
        C4: "=VLOOKUP(A4,$G$4:$H$8,2)",
        C5: "=VLOOKUP(A5,$G$4:$H$8,2,FALSE)",
        C6: "=VLOOKUP(A6,$G$4:$H$8,2,FALSE)",
        D2: "=B2*C2",
        D3: "=B3*C3",
        D4: "=B4*C4",
        D5: "=B5*C5",
        D6: "=B6*#REF!",
        E2: "=D2*$H$1",
        E3: "=D3*$H$1",
        E4: "=D4*H2",
        E5: "=D5*$H$1",
        E6: "=D6*$H$1",
        F2: 6,
        F3: 4,
        F4: 9,
        F5: "'12",
        F6: 5,
        A8: "Total",
        D8: "=SUM(D2:D6)",
        E8: "=SUM(E2:E6)",
        F8: "=SUM(F2:F6)",
    },
    formats: {
        ...Object.fromEntries(
            ["C", "D", "E", "F"].flatMap((c) =>
                [2, 3, 4, 5, 6, 8].map((r) => [c + R(r), currency]),
            ),
        ),
        ...Object.fromEntries([4, 5, 6, 7, 8].map((r) => [`H${R(r)}`, currency])),
        H1: { number: "percent" },
        A8: { bold: true },
    },
    headers: ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "G3", "H3"],
    locked: ["A1:H1", "G3:H8"],
    start: "C2",
};

const ORDER_ISSUES: readonly FixIssue[] = [
    {
        cell: "C4",
        symptom: "The stapler (SKU 103) is priced at $1.20, but the price list says $8.00.",
        checks: [
            {
                kind: "value",
                cells: "C4",
                expect: { formula: "=VLOOKUP(A4,$G$4:$H$8,2,FALSE)" },
                formula: true,
                changes: [
                    { set: { H6: 9 }, label: "the stapler's list price changed to $9.00" },
                    { set: { A4: 104 }, label: "the SKU in A4 changed to 104" },
                ],
            },
        ],
        hint: "Compare C4's formula with C3's. One argument is missing.",
        answer: "Add FALSE as the fourth argument: `=VLOOKUP(A4,$G$4:$H$8,2,FALSE)`.",
        why: "Without FALSE, VLOOKUP uses approximate match on an unsorted list and picks the wrong row.",
    },
    {
        cell: "E4",
        symptom: "One tax amount shows $0.00.",
        checks: [
            {
                kind: "value",
                cells: "E4",
                expect: { formula: "=D4*$H$1" },
                formula: true,
                changes: [{ set: { H1: 0.1 }, label: "the tax rate changed to 10%" }],
            },
        ],
        hint: "E4 reads H2, which is empty. The rate is in H1.",
        answer: "`=D4*$H$1`",
        why: "The rate reference slid when the formula was copied. $H$1 keeps it on the rate.",
    },
    {
        cell: "D6",
        symptom: "The tape subtotal shows #REF!, and so does its tax.",
        checks: [{ kind: "value", cells: "D6", expect: { formula: "=B6*C6" }, formula: true }],
        hint: "A column this formula used was deleted. Rebuild it from the row above.",
        answer: "`=B6*C6`",
        why: "#REF! means the formula points at a cell that no longer exists. Rewrite the reference.",
    },
    {
        cell: "F5",
        symptom: "Shipping should total $36.00, but F8 shows $24.00.",
        checks: [{ kind: "value", cells: "F5", expect: 12 }],
        hint: "F5 is aligned to the left. Numbers align right; text aligns left.",
        answer: "Select F5 and type `12` to replace the text.",
        why: "F5 held 12 stored as text, which SUM skips. Retyping it stores a number.",
    },
];

const SAMPLE_STEPS: readonly FixStep[] = [
    {
        format: "fix",
        title: "Fix the order sheet",
        task: "Four problems were reported in this order sheet. Find each one and fix it. The price list is in `G3:H8`.",
        sheet: ORDER_SHEET,
        issues: ORDER_ISSUES,
        checks: ORDER_ISSUES.flatMap((issue) => issue.checks),
        done: "Every subtotal follows its price, the rate is locked, and SUM sees every number.",
        solution: [
            { do: "enter", cell: "C4", text: "=VLOOKUP(A4,$G$4:$H$8,2,FALSE)" },
            { do: "enter", cell: "E4", text: "=D4*$H$1" },
            { do: "enter", cell: "D6", text: "=B6*C6" },
            { do: "enter", cell: "F5", text: "12" },
        ],
    },
];

const fix = defineFormat<FixStep>({
    id: "fix",
    label: "Fix the sheet",
    icon: "wrench",
    kicker: "Fix the sheet",
    family: "apply",
    description:
        "A sheet with planted problems and a list of symptoms. Find each cause and fix it.",
    // The renderer passes the step as the last problem is fixed, with its own message.
    live: false,
    idle: () => "Find each problem in the sheet and fix it. Fixed items tick off in the list.",
    validate: (step) => {
        const problems: string[] = [];
        if (!step.issues.length) problems.push("A fix step needs at least one issue.");
        for (const issue of step.issues)
            if (!issue.checks.length) problems.push(`The issue in ${issue.cell} has no checks.`);
        const listed = new Set(step.checks ?? []);
        if (step.issues.some((issue) => issue.checks.some((c) => !listed.has(c))))
            problems.push("List every issue's checks in the step's checks, so it can be judged.");
        return problems;
    },
    // The ribbon over the sheet: rule buttons, the rule box and the New rule dialog.
    replay: replayRibbon,
    sample: { format: "fix", steps: SAMPLE_STEPS },
});

export default fix;
