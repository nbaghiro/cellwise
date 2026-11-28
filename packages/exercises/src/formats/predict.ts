// Predict: read a formula and say what it returns or where a filled reference lands, by picking an
// option or typing a number. Then the sheet runs it, so the answer appears in place. A wrong
// guess still reveals and explains, and counts one miss.
import type { CellFormat } from "@cellwise/grid/model";
import { defineFormat } from "../core/format";
import type { StepSession } from "../core/session";
import type { SheetSpec } from "../core/sheet";
import type { Message, RichText } from "../core/text";
import type { StepBase } from "../core/types";
import { showValue } from "../core/values";
import { ORDER_SHEET } from "./guided";

export interface PredictStep extends StepBase {
    readonly question: RichText;
    /** Options to pick from; a number box when left out. */
    readonly options?: readonly string[];
    /** The index of the right option, or the number to type. */
    readonly answer: number;
    /** How the answer is written in "The answer is ..." for a typed number. */
    readonly answerFormat?: CellFormat;
    /** Cells written one by one after checking, as [cell, input]. */
    readonly reveal?: readonly (readonly [string, string])[];
    /** Shows formulas instead of values once the reveal is done. */
    readonly showFormulas?: boolean;
    readonly explain: RichText;
}

/** What a learner gave: an option's index, or the text in the number box. */
export type PredictAnswer = { readonly pick: number | null } | { readonly typed: string };

export type PredictVerdict =
    | { readonly kind: "need"; readonly message: Message }
    | { readonly kind: "right" | "wrong"; readonly message: Message };

/** Tolerance for a typed number: within half a cent counts. */
const TYPED_TOLERANCE = 0.005;

/** A typed number with $, commas, % and spaces ignored, or null when it isn't one. */
export function readTyped(text: string): number | null {
    const cleaned = text.replace(/[$,%\s]/g, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
}

export function judgePredict(step: PredictStep, answer: PredictAnswer): PredictVerdict {
    let right: boolean;
    if (step.options) {
        const pick = "pick" in answer ? answer.pick : null;
        if (pick === null)
            return {
                kind: "need",
                message: { lead: "Pick an answer first.", detail: "Number keys work too." },
            };
        right = pick === step.answer;
    } else {
        const n = "typed" in answer ? readTyped(answer.typed) : null;
        if (n === null) return { kind: "need", message: { lead: "Type a number first." } };
        right = Math.abs(n - step.answer) < TYPED_TOLERANCE;
    }
    if (right) return { kind: "right", message: { lead: "Right.", detail: step.explain } };
    const lead = step.options
        ? `Not quite. It's ${step.options[step.answer] ?? ""}.`
        : `Not quite. The answer is ${showValue(step.answer, step.answerFormat)}.`;
    return { kind: "wrong", message: { lead, detail: step.explain } };
}

/** Writes the reveal into the sheet at once, for replays without a screen. */
function revealNow(step: PredictStep, session: StepSession): void {
    const sheet = session.state.sheet;
    if (!sheet) return;
    for (const [cell, input] of step.reveal ?? []) {
        const { sheet: on, addrs } = sheet.resolve(cell);
        const addr = addrs[0];
        if (addr) sheet.setInput(on, addr, input);
    }
}

/** Plays a verdict on the session: pass, or a miss that still moves on. */
export function applyPredict(session: StepSession, verdict: PredictVerdict): void {
    if (verdict.kind === "need") session.note(verdict.message);
    else if (verdict.kind === "right") session.pass(verdict.message);
    else {
        session.fail(verdict.message);
        session.setPrimary("Continue");
    }
}

const replays = new WeakMap<StepSession, PredictAnswer>();

const cur: CellFormat = { number: "currency" };
const PRICES: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: {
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
        E1: "Result",
    },
    formats: { C2: cur, C3: cur, C4: cur, C5: cur, C6: cur, E2: cur },
    widths: { B: 96, E: 200 },
    headers: ["A1:C1", "E1"],
    start: "E2",
};

const orderRows = Object.fromEntries(
    Object.entries(ORDER_SHEET.cells ?? {}).filter(([a]) => /^[A-G][1-5]$/.test(a)),
);

const SAMPLE: readonly PredictStep[] = [
    {
        format: "predict",
        title: "What happens to G1?",
        task: "Before you write the tax formula, predict what goes wrong with the obvious version.",
        sheet: {
            rows: 6,
            cols: 7,
            cells: {
                ...orderRows,
                D2: "=B2*C2",
                D3: "=B3*C3",
                D4: "=B4*C4",
                D5: "=B5*C5",
                E2: "=D2*G1",
            },
            formats: {
                G1: { number: "percent" },
                ...Object.fromEntries(
                    ["B", "D", "E"].flatMap((c) =>
                        [2, 3, 4, 5].map((r) => [`${c}${String(r)}`, cur]),
                    ),
                ),
            },
            widths: { A: 100, F: 80, G: 64 },
            headers: ["A1:F1"],
            start: "E2",
        },
        question: "E2 holds `=D2*G1`. You fill it down to E4. What formula ends up in E4?",
        options: ["=D4*G1", "=D4*G3", "=D2*G1", "=D4*G4"],
        answer: 1,
        reveal: [
            ["E3", "=D3*G2"],
            ["E4", "=D4*G3"],
            ["E5", "=D5*G4"],
        ],
        showFormulas: true,
        explain:
            "Both references move down two rows, so G1 becomes G3. G3 is empty, which is why the tax shows $0.00.",
        solution: [{ do: "press", key: "2" }],
    },
    {
        format: "predict",
        title: "Read it first",
        task: "Read the formula in `E2` before it runs.",
        sheet: PRICES,
        question: 'What does `=XLOOKUP("P-102", A2:A6, C2:C6)` return?',
        options: ["Pens", "$1.20", "P-102", "2"],
        answer: 1,
        reveal: [["E2", '=XLOOKUP("P-102", A2:A6, C2:C6)']],
        explain: "P-102 is in row 3 of the look-in range, so XLOOKUP returns C3, the price.",
        solution: [{ do: "press", key: "2" }],
    },
    {
        format: "predict",
        title: "Work it out",
        task: "Read the formula in `C2` and work out what it shows.",
        sheet: {
            rows: 3,
            cols: 3,
            cells: { A1: "Units", B1: "Price", C1: "Revenue", A2: 50, B2: 25 },
            formats: { B2: cur, C2: cur },
            widths: { C: 110 },
            headers: ["A1:C1"],
            start: "C2",
        },
        question: "`C2` will hold `=A2*B2`. What number does it show?",
        answer: 1250,
        answerFormat: cur,
        reveal: [["C2", "=A2*B2"]],
        explain: "50 units at $25.00 each is $1,250.00.",
        solution: [{ do: "type", text: "1250" }],
    },
];

const predict = defineFormat<PredictStep>({
    id: "predict",
    label: "Predict",
    icon: "eye",
    kicker: "Predict",
    family: "learn",
    description:
        "Read a formula and predict what it returns or where a filled reference lands, then watch it happen.",
    live: false,
    idle: () => "Make your prediction, then check it.",
    validate: (step) => {
        const problems: string[] = [];
        if (step.options && !step.options[step.answer])
            problems.push("The answer isn't one of the options.");
        if (step.options && step.options.length > 9)
            problems.push("Number keys reach nine options at most.");
        return problems;
    },
    replay: (step, action, session) => {
        if (action.do === "press" && /^[1-9]$/.test(action.key)) {
            replays.set(session, { pick: Number(action.key) - 1 });
        } else if (action.do === "click" && action.testid === "fmt-predict-option") {
            replays.set(session, { pick: Number(action.value ?? "-1") });
        } else if (action.do === "type") {
            replays.set(session, { typed: action.text });
        } else return false;
        session.bind({
            check: () => {
                const verdict = judgePredict(step, replays.get(session) ?? { pick: null });
                if (verdict.kind !== "need") revealNow(step, session);
                applyPredict(session, verdict);
            },
        });
        return true;
    },
    sample: {
        format: "predict",
        steps: SAMPLE,
    },
});

export default predict;
