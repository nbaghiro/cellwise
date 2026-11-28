// Assemble: build a formula by tapping tokens in order, with a few distractors in the bank. The
// built formula runs in a copy of the sheet and is judged on its value, then on changed inputs, so
// any working order passes.
import type { CellFormat, CellValue } from "@cellwise/grid/model";
import { isError } from "@cellwise/grid/model";
import { expectedValues } from "../checks/value";
import type { Expected, InputChange } from "../checks/types";
import { defineFormat } from "../core/format";
import type { HintLevel } from "../core/hints";
import type { StepSession } from "../core/session";
import type { ExerciseSheet, SheetSpec } from "../core/sheet";
import { createSheet } from "../core/sheet";
import { code } from "../core/text";
import type { Message, RichText } from "../core/text";
import type { StepBase } from "../core/types";
import { sameValue, showValue } from "../core/values";

export interface AssembleStep extends StepBase {
    /** The cell the formula is built for. */
    readonly target: string;
    /** The right tokens in order, without the "=". */
    readonly tokens: readonly string[];
    /** Distractors mixed into the bank. */
    readonly extra?: readonly string[];
    /** What the target should show: a value, or a formula computed in the same sheet. */
    readonly expect: Expected;
    /** Inputs changed to see whether the built formula follows the data. */
    readonly changes?: readonly InputChange[];
    /** How values are written in messages and the preview. */
    readonly valueFormat?: CellFormat;
    /** The tip when the value is wrong; "Check the order of the arguments." when left out. */
    readonly wrongTip?: RichText;
    readonly explain?: RichText;
}

export interface BankToken {
    readonly text: string;
    /** Position in the right order, or -1 for a distractor. */
    readonly order: number;
}

/**
 * The bank in a fixed mixed order, the same on every visit so a learner can come back to it. The
 * order comes from a hash of each token's place, as in the reference.
 */
export function bankOf(step: AssembleStep): BankToken[] {
    const items = [
        ...step.tokens.map((text, i) => ({ text, order: i, key: i })),
        ...(step.extra ?? []).map((text, i) => ({ text, order: -1, key: 100 + i })),
    ];
    const rank = (key: number) => (key * 7919 + 13) % 31;
    return items
        .map((item, at) => ({ item, at }))
        .sort((a, b) => rank(a.item.key) - rank(b.item.key) || a.at - b.at)
        .map(({ item }) => ({ text: item.text, order: item.order }));
}

export const formulaOf = (tokens: readonly string[]): string => `=${tokens.join("")}`;

function sheetFor(spec: SheetSpec | "keep" | undefined, sheet: ExerciseSheet | null) {
    if (sheet) return sheet;
    return createSheet(spec && spec !== "keep" ? spec : {});
}

/** The value the target shows with a formula, computed in a copy. */
export function previewValue(sheet: ExerciseSheet, target: string, formula: string): CellValue {
    const copy = sheet.clone();
    const { sheet: on, addrs } = copy.resolve(target);
    const addr = addrs[0] ?? target;
    copy.setInput(on, addr, formula);
    return copy.getValue(on, addr);
}

function wanted(sheet: ExerciseSheet, step: AssembleStep): CellValue {
    return expectedValues(sheet, sheet.resolve(step.target), [step.expect])[0] ?? null;
}

function withChange(sheet: ExerciseSheet, change: InputChange): ExerciseSheet {
    const copy = sheet.clone();
    for (const [ref, value] of Object.entries(change.set)) {
        const { sheet: on, addrs } = copy.resolve(ref);
        for (const addr of addrs) copy.setInput(on, addr, value === null ? "" : String(value));
    }
    return copy;
}

export type AssembleVerdict =
    | { readonly ok: true; readonly message: Message; readonly formula: string }
    | { readonly ok: false; readonly message: Message };

export function judgeAssemble(
    step: AssembleStep,
    placed: readonly string[],
    sheet: ExerciseSheet | null,
): AssembleVerdict {
    if (!placed.length)
        return {
            ok: false,
            message: {
                lead: "The formula is empty.",
                detail: "Tap the tokens in order, starting with the function name.",
            },
        };
    const base = sheetFor(step.sheet, sheet);
    const formula = formulaOf(placed);
    const value = previewValue(base, step.target, formula);
    const want = wanted(base, step);
    const show = (v: CellValue) => showValue(v, step.valueFormat);
    if (isError(value)) {
        const order = value.code === "#NAME?" || value.code === "#VALUE!";
        return {
            ok: false,
            message: {
                lead: `That formula returns ${value.code}.`,
                detail: order
                    ? "Check the order: function name, open bracket, arguments separated by commas, close bracket."
                    : "Check which range each argument points at.",
            },
        };
    }
    if (!sameValue(value, want))
        return {
            ok: false,
            message: {
                lead: `It returns ${show(value)}, not ${show(want)}.`,
                detail: step.wrongTip ?? "Check the order of the arguments.",
            },
        };
    for (const change of step.changes ?? []) {
        const changed = withChange(base, change);
        if (!sameValue(previewValue(changed, step.target, formula), wanted(changed, step)))
            return {
                ok: false,
                message: {
                    lead: "Right value, wrong reason.",
                    detail: `When ${change.label}, it stopped matching.${change.tip ? ` ${change.tip}` : ""}`,
                },
            };
    }
    return {
        ok: true,
        formula,
        message: { lead: `${show(value)}.`, detail: step.explain ?? "That formula works." },
    };
}

/** Hints: a nudge, then the first token out of place or the next one, then the answer. */
export function assembleHint(step: AssembleStep, level: HintLevel, placed: readonly string[]) {
    if (level === 1)
        return {
            lead: "Nudge.",
            detail: step.hints?.[0] ?? "Start with the function name and its opening bracket.",
        };
    if (level === 2) {
        const wrong = placed.findIndex((t, i) => t !== step.tokens[i]);
        if (wrong < 0)
            return {
                lead: "So far so good.",
                detail: `The next token is ${code(step.tokens[placed.length] ?? "")}.`,
            };
        return {
            lead: `Token ${String(wrong + 1)} is out of place.`,
            detail: "Tap it to take it back.",
        };
    }
    return { lead: "The answer.", detail: code(formulaOf(step.tokens)) };
}

/** Writes a passing formula into the target and passes the step. */
export function applyAssemble(session: StepSession, step: AssembleStep, verdict: AssembleVerdict) {
    if (!verdict.ok) {
        session.fail(verdict.message);
        return;
    }
    const sheet = session.state.sheet;
    if (sheet) {
        const { sheet: on, addrs } = sheet.resolve(step.target);
        sheet.setInput(on, addrs[0] ?? step.target, verdict.formula);
    }
    session.pass(verdict.message);
    session.mark(step.target, "ok");
}

// What a replay has placed so far, for the step it belongs to.
const replays = new WeakMap<StepSession, { step: AssembleStep; placed: string[] }>();

const cur: CellFormat = { number: "currency" };
const SALES = {
    A1: "Region",
    B1: "Rep",
    C1: "Revenue",
    A2: "North",
    B2: "Ana",
    C2: 1200,
    A3: "South",
    B3: "Ben",
    C3: 950,
    A4: "North",
    B4: "Chen",
    C4: 780,
    A5: "East",
    B5: "Dee",
    C5: 1430,
    A6: "North",
    B6: "Eli",
    C6: 610,
    A7: "West",
    B7: "Fay",
    C7: 1105,
    A8: "South",
    B8: "Gus",
    C8: 870,
};
const PRICES = {
    A1: "SKU",
    B1: "Item",
    C1: "Price",
    A2: "P-101",
    B2: "Notebook",
    C2: 4.5,
    A3: "P-102",
    B3: "Pens",
    C3: 1.2,
    A4: "P-103",
    B4: "Stapler",
    C4: 8,
    A5: "P-104",
    B5: "Folders",
    C5: 2.75,
    A6: "P-105",
    B6: "Tape",
    C6: 3.1,
};

const SAMPLE: readonly AssembleStep[] = [
    {
        format: "assemble",
        title: "Count the big orders",
        task: "Build a formula for `E2` that counts orders over $1,000.",
        sheet: {
            rows: 9,
            cols: 5,
            cells: { ...SALES, E1: "Over $1,000" },
            formats: Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => [`C${r}`, cur])),
            widths: { E: 110 },
            headers: ["A1:C1", "E1"],
            start: "E2",
        },
        target: "E2",
        tokens: ["COUNTIF(", "C2:C8", ", ", '">1000"', ")"],
        extra: ["SUMIF(", "A2:A8", '"North"'],
        expect: { formula: '=COUNTIF(C2:C8,">1000")' },
        changes: [{ set: { C4: 1780 }, label: "Chen's revenue rose to $1,780" }],
        hints: [
            "You're counting, not adding.",
            "COUNTIF takes the range and then the condition in quotes.",
        ],
        explain: "Ana, Dee and Fay each sold more than $1,000.",
        solution: ["COUNTIF(", "C2:C8", ", ", '">1000"', ")"].map((value) => ({
            do: "click" as const,
            testid: "fmt-assemble-token",
            attr: "data-value",
            value,
        })),
    },
    {
        format: "assemble",
        title: "Say what to show when it's missing",
        task: "P-999 isn't in the price list. Build a formula for `F2` that shows `Not found` instead of `#N/A`.",
        concept: "XLOOKUP's fourth argument is what to return when nothing matches.",
        sheet: {
            rows: 7,
            cols: 6,
            cells: { ...PRICES, E1: "Order SKU", F1: "Price", E2: "P-999" },
            formats: { C2: cur, C3: cur, C4: cur, C5: cur, C6: cur, F2: cur },
            widths: { B: 96, E: 100 },
            headers: ["A1:C1", "E1:F1"],
            start: "F2",
        },
        target: "F2",
        tokens: ["XLOOKUP(", "E2", ", ", "A2:A6", ", ", "C2:C6", ", ", '"Not found"', ")"],
        extra: ["B2:B6", "VLOOKUP(", "FALSE"],
        expect: { formula: '=XLOOKUP(E2,A2:A6,C2:C6,"Not found")' },
        changes: [
            {
                set: { E2: "P-103" },
                label: "E2 changed to P-103",
                tip: "The formula should still look up whatever is in E2.",
            },
        ],
        hints: [
            "Same three arguments as before, then one more.",
            'The last argument is the text `"Not found"`, before the closing bracket.',
        ],
        explain: "When the SKU exists you get its price. When it doesn't, you get the message.",
        solution: ["XLOOKUP(", "E2", ", ", "A2:A6", ", ", "C2:C6", ", ", '"Not found"', ")"].map(
            (value) => ({
                do: "click" as const,
                testid: "fmt-assemble-token",
                attr: "data-value",
                value,
            }),
        ),
    },
];

const assemble = defineFormat<AssembleStep>({
    id: "assemble",
    label: "Assemble",
    icon: "puzzle",
    kicker: "Build the formula",
    family: "learn",
    description: "Build a formula by tapping tokens in order. The result previews as you go.",
    live: false,
    idle: () => "Build the formula from the tokens, then check it.",
    validate: (step) => {
        const problems: string[] = [];
        const verdict = judgeAssemble(step, step.tokens, null);
        if (!verdict.ok) problems.push(`The tokens in order don't pass: ${verdict.message.lead}`);
        return problems;
    },
    // A solution clicks bank tokens by their text.
    replay: (step, action, session) => {
        if (action.do !== "click" || action.testid !== "fmt-assemble-token") return false;
        let state = replays.get(session);
        if (state?.step !== step) replays.set(session, (state = { step, placed: [] }));
        const { placed } = state;
        placed.push(action.value ?? "");
        session.bind({
            check: () => {
                applyAssemble(session, step, judgeAssemble(step, placed, session.state.sheet));
            },
        });
        return true;
    },
    sample: {
        format: "assemble",
        steps: SAMPLE,
    },
});

export default assemble;
