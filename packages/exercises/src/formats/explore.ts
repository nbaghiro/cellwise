// Explore: a slider drives one input cell, bars follow the cells it feeds, and a question asks what
// changed. The question unlocks once the slider has been moved through its range.
import type { CellFormat } from "@cellwise/grid/model";
import { defineFormat } from "../core/format";
import type { StepSession } from "../core/session";
import type { Message, RichText } from "../core/text";
import type { StepBase } from "../core/types";

export interface ExploreInput {
    readonly cell: string;
    readonly min: number;
    readonly max: number;
    readonly step?: number;
    readonly label: string;
    readonly format?: CellFormat;
    /** Added to the "move the slider" line. */
    readonly hint?: string;
}

export interface ExploreWatch {
    readonly cells: readonly string[];
    /** A short name under each bar; the cell address when left out. */
    readonly names?: readonly string[];
    readonly label: string;
    readonly format?: CellFormat;
    /** The value a full bar stands for; the largest watched value when left out. */
    readonly max?: number;
}

export interface ExploreStep extends StepBase {
    readonly input: ExploreInput;
    readonly watch: ExploreWatch;
    readonly question: RichText;
    readonly options: readonly string[];
    readonly answer: number;
    readonly explain: RichText;
    /** The tip after a wrong answer. */
    readonly miss?: RichText;
}

/** Arrow keys on a focused slider, as steps up or down. */
const ARROWS: Readonly<Record<string, number>> = {
    ArrowRight: 1,
    ArrowUp: 1,
    ArrowLeft: -1,
    ArrowDown: -1,
};

/** Moves needed before Check takes an answer. */
export const MIN_MOVES = 3;

export type ExploreVerdict =
    | { readonly kind: "need"; readonly message: Message }
    | { readonly kind: "right" | "wrong"; readonly message: Message };

export function judgeExplore(
    step: ExploreStep,
    moves: number,
    pick: number | null,
): ExploreVerdict {
    if (moves < MIN_MOVES) {
        const lead = "Move the slider through its range first.";
        return {
            kind: "need",
            message: step.input.hint ? { lead, detail: step.input.hint } : { lead },
        };
    }
    if (pick === null) return { kind: "need", message: { lead: "Pick an answer first." } };
    if (pick === step.answer)
        return { kind: "right", message: { lead: "Right.", detail: step.explain } };
    return {
        kind: "wrong",
        message: {
            lead: "Look again.",
            detail: step.miss ?? "Move the slider slowly near the point where the numbers change.",
        },
    };
}

export function applyExplore(session: StepSession, verdict: ExploreVerdict): void {
    if (verdict.kind === "need") session.note(verdict.message);
    else if (verdict.kind === "right") session.pass(verdict.message);
    else session.fail(verdict.message);
}

interface ReplayState {
    step: ExploreStep;
    moves: number;
    pick: number | null;
}
const replays = new WeakMap<StepSession, ReplayState>();

const SAMPLE: readonly ExploreStep[] = [
    {
        format: "explore",
        title: "Watch the discount start",
        task: "Orders of 100 units or more get 10% off. Drag the quantity and watch the total.",
        concept: "`D2` holds `=IF(B2>=100, B2*C2*0.9, B2*C2)`.",
        sheet: {
            rows: 3,
            cols: 4,
            cells: {
                A1: "Order",
                B1: "Qty",
                C1: "Unit price",
                D1: "Total",
                A2: "Pens",
                B2: 80,
                C2: 1.2,
                D2: "=IF(B2>=100, B2*C2*0.9, B2*C2)",
            },
            formats: { C2: { number: "currency" }, D2: { number: "currency" } },
            headers: ["A1:D1"],
            locked: ["A1:D1", "A2", "C2:D2"],
            start: "B2",
        },
        input: { cell: "B2", min: 80, max: 120, label: "Quantity" },
        watch: {
            cells: ["B2", "D2"],
            names: ["Qty", "Total"],
            label: "Quantity and total",
            max: 140,
        },
        question: "What happens to the total when the quantity goes from 99 to 100?",
        options: [
            "It goes up by $1.20",
            "It drops, because the discount starts",
            "Nothing changes",
            "It doubles",
        ],
        answer: 1,
        explain:
            "99 units cost $118.80. 100 units cost $108.00 because the IF switches to the discounted branch.",
        miss: "Move the slider one step at a time around 100 and watch D2.",
        hints: [
            "Watch D2 as the quantity crosses 100.",
            "At 99, D2 is $118.80. Move to 100 and read it again.",
        ],
        solution: [
            { do: "type", text: "98" },
            { do: "type", text: "99" },
            { do: "type", text: "100" },
            { do: "press", key: "2" },
        ],
    },
    {
        format: "explore",
        title: "Rounding to places",
        task: "Change how many decimal places ROUND keeps, and watch the result.",
        concept: "`C2` holds `=ROUND(A2, B2)`.",
        sheet: {
            rows: 3,
            cols: 3,
            cells: {
                A1: "Value",
                B1: "Places",
                C1: "Rounded",
                A2: 1234.5678,
                B2: 2,
                C2: "=ROUND(A2, B2)",
            },
            headers: ["A1:C1"],
            locked: ["A1:C1", "A2", "C2"],
            widths: { A: 110, C: 110 },
            start: "B2",
        },
        input: { cell: "B2", min: -3, max: 3, label: "Places" },
        watch: { cells: ["A2", "C2"], names: ["Value", "Rounded"], label: "Before and after" },
        question: "What does a negative number of places do?",
        options: [
            "Gives an error",
            "Rounds to tens, hundreds and thousands",
            "Rounds down only",
            "Adds decimal places",
        ],
        answer: 1,
        explain: "ROUND(A2, -2) rounds to the nearest hundred, so 1234.5678 becomes 1200.",
        solution: [
            { do: "type", text: "1" },
            { do: "type", text: "0" },
            { do: "type", text: "-2" },
            { do: "press", key: "2" },
        ],
    },
];

const explore = defineFormat<ExploreStep>({
    id: "explore",
    label: "Explore",
    icon: "sliders-horizontal",
    kicker: "Explore",
    family: "learn",
    description:
        "Move an input and watch the sheet recalculate, then answer a question about what changed.",
    live: false,
    idle: () => "Move the slider and watch the sheet. Then answer the question.",
    validate: (step) => {
        const problems: string[] = [];
        if (!step.options[step.answer]) problems.push("The answer isn't one of the options.");
        if (step.input.max <= step.input.min) problems.push("The slider's range is empty.");
        const clicks = step.solution?.some(
            (a) => a.do === "click" && a.testid === "fmt-explore-slider",
        );
        const start = typeof step.sheet === "object" ? step.sheet.cells?.[step.input.cell] : null;
        if (clicks && start !== (step.input.min + step.input.max) / 2)
            problems.push("A click on the slider moves it unless it starts at its midpoint.");
        return problems;
    },
    // A solution moves the slider, by typing values into the input cell or by clicking it and
    // pressing arrow keys as a browser would, then picks an answer by number key or by clicking.
    replay: (step, action, session) => {
        let state = replays.get(session);
        if (state?.step !== step) replays.set(session, (state = { step, moves: 0, pick: null }));
        const sheet = session.state.sheet;
        const { sheet: on, addrs } = sheet?.resolve(step.input.cell) ?? { sheet: "", addrs: [] };
        const addr = addrs[0] ?? step.input.cell;
        const nudge = ARROWS[action.do === "press" ? action.key : ""];
        if (action.do === "type" && sheet) {
            sheet.setInput(on, addr, action.text);
            state.moves++;
        } else if (nudge !== undefined && sheet) {
            const now = sheet.getValue(on, addr);
            const { min, max } = step.input;
            const next = (typeof now === "number" ? now : min) + nudge * (step.input.step ?? 1);
            sheet.setInput(on, addr, String(Math.min(max, Math.max(min, next))));
            state.moves++;
        } else if (action.do === "click" && action.testid === "fmt-explore-slider") {
            // Focuses the slider; a solution clicks it while it sits at its midpoint.
        } else if (action.do === "press" && /^[1-9]$/.test(action.key)) {
            state.pick = Number(action.key) - 1;
        } else if (action.do === "click" && action.testid === "fmt-explore-option") {
            state.pick = Number(action.value ?? "-1");
        } else return false;
        session.bind({
            check: () => {
                applyExplore(session, judgeExplore(step, state.moves, state.pick));
            },
        });
        return true;
    },
    sample: {
        format: "explore",
        steps: SAMPLE,
    },
});

export default explore;
