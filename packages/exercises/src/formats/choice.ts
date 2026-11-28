// Choice: two to four cards, each with a reason that shows after answering. Used only where a grid
// adds nothing, such as picking a chart or reading which range a function returns. A wrong pick
// says why and lets you try again.
import { defineFormat } from "../core/format";
import type { StepSession } from "../core/session";
import type { Message, RichText } from "../core/text";
import type { StepBase } from "../core/types";

export type ChoiceChart = "line" | "column" | "pie" | "scatter";

/** A small picture on a card: a chart of some numbers, or a mini table with a range highlighted. */
export type ChoiceVisual =
    | { readonly kind: "chart"; readonly chart: ChoiceChart; readonly data: readonly number[] }
    | {
          readonly kind: "range";
          /** The table's rows, the first one headers. */
          readonly rows: readonly (readonly string[])[];
          /** Highlighted cells as [first row, first column, last row, last column] from 0. */
          readonly highlight: readonly [number, number, number, number];
          /** Which reference colour, 1 to 6. */
          readonly color?: 1 | 2 | 3 | 4 | 5 | 6;
      };

export interface ChoiceOption {
    readonly label: string;
    readonly visual?: ChoiceVisual;
    readonly why?: RichText;
}

export interface ChoiceStep extends StepBase {
    readonly question: RichText;
    readonly options: readonly ChoiceOption[];
    readonly answer: number;
    readonly explain: RichText;
    /** Cards per row; two when left out. */
    readonly cols?: number;
}

export type ChoiceVerdict =
    | { readonly kind: "need"; readonly message: Message }
    | { readonly kind: "right" | "wrong"; readonly message: Message };

export function judgeChoice(step: ChoiceStep, pick: number | null): ChoiceVerdict {
    if (pick === null) return { kind: "need", message: { lead: "Pick an answer first." } };
    if (pick === step.answer)
        return { kind: "right", message: { lead: "Right.", detail: step.explain } };
    return {
        kind: "wrong",
        message: { lead: "Not that one.", detail: step.options[pick]?.why ?? "Try another." },
    };
}

export function applyChoice(session: StepSession, verdict: ChoiceVerdict): void {
    if (verdict.kind === "need") session.note(verdict.message);
    else if (verdict.kind === "right") session.pass(verdict.message);
    else session.fail(verdict.message);
}

const replays = new WeakMap<StepSession, number>();

const PRICE_ROWS = [
    ["SKU", "Item", "Price"],
    ["P-101", "Notebook", "4.50"],
    ["P-102", "Pens", "1.20"],
    ["P-103", "Stapler", "8.00"],
];
const MONTHS = [5, 7, 6, 9, 11, 10];

const SAMPLE: readonly ChoiceStep[] = [
    {
        format: "choice",
        title: "Pick the chart",
        cols: 4,
        task: "The data is six monthly totals. The point of the chart is whether revenue is rising.",
        hints: [
            "Think about what the horizontal axis would be.",
            "Months are in order, and the trend across them is what matters.",
        ],
        question: "You want to show monthly revenue from January to June. Which chart reads best?",
        options: [
            {
                label: "Line",
                visual: { kind: "chart", chart: "line", data: MONTHS },
                why: "A line shows change over time, and the eye follows it left to right.",
            },
            {
                label: "Pie",
                visual: { kind: "chart", chart: "pie", data: MONTHS },
                why: "Six slices of similar size are hard to compare, and a pie hides the order of months.",
            },
            {
                label: "Scatter",
                visual: { kind: "chart", chart: "scatter", data: [...MONTHS, 8, 4] },
                why: "Scatter compares two numeric measures. Months are a sequence, not a measure.",
            },
            {
                label: "Column",
                visual: { kind: "chart", chart: "column", data: MONTHS },
                why: "Columns work too, but a line shows the trend more directly, and it scales better to a full year.",
            },
        ],
        answer: 0,
        explain: "Use a line when the horizontal axis is time and the trend is the point.",
        solution: [{ do: "press", key: "1" }],
    },
    {
        format: "choice",
        title: "Which range comes back?",
        kicker: "Check your understanding",
        cols: 3,
        question: "You want each order's item name. Which range is the return range?",
        options: [
            {
                label: "A2:A6",
                visual: { kind: "range", rows: PRICE_ROWS, highlight: [1, 0, 3, 0] },
                why: "That's the look-in range. It holds what you search for, not what you get back.",
            },
            {
                label: "B2:B6",
                visual: {
                    kind: "range",
                    rows: PRICE_ROWS,
                    highlight: [1, 1, 3, 1],
                    color: 2,
                },
                why: "The names are in column B, so B2:B6 is the return range.",
            },
            {
                label: "A1:C6",
                visual: {
                    kind: "range",
                    rows: PRICE_ROWS,
                    highlight: [0, 0, 3, 2],
                    color: 3,
                },
                why: "That's the whole table. VLOOKUP takes a table; XLOOKUP takes one column to return.",
            },
        ],
        answer: 1,
        explain:
            "The return range is the column with the answer in it. It needs the same number of rows as the look-in range.",
        solution: [{ do: "press", key: "2" }],
    },
    {
        format: "choice",
        title: "Why XLOOKUP?",
        kicker: "Recall",
        cols: 1,
        question:
            "A colleague's VLOOKUP returns the wrong price but no error. What's the most likely cause?",
        options: [
            {
                label: "The fourth argument was left out, so it used approximate match",
                why: "Right. Without FALSE, VLOOKUP finds the closest smaller value in a list it assumes is sorted.",
            },
            {
                label: "The SKU column isn't the first column of the table",
                why: "That would usually return #N/A rather than a wrong value.",
            },
            {
                label: "The table has a header row",
                why: "Headers don't cause wrong matches.",
            },
        ],
        answer: 0,
        explain: "XLOOKUP uses exact match by default, which is one reason to prefer it.",
        solution: [{ do: "press", key: "1" }],
    },
];

const choice = defineFormat<ChoiceStep>({
    id: "choice",
    label: "Choice",
    icon: "list-checks",
    kicker: "Choose",
    family: "learn",
    description:
        "Multiple choice with visual options, such as charts or highlighted ranges. Used only where a grid adds nothing.",
    live: false,
    idle: () => "Choose an answer. Number keys work too.",
    validate: (step) => {
        const problems: string[] = [];
        if (step.options.length < 2 || step.options.length > 4)
            problems.push("A choice has two to four options.");
        if (!step.options[step.answer]) problems.push("The answer isn't one of the options.");
        if (step.options.some((o) => !o.why)) problems.push("Every option needs its why.");
        return problems;
    },
    replay: (step, action, session) => {
        if (action.do === "press" && /^[1-9]$/.test(action.key))
            replays.set(session, Number(action.key) - 1);
        else if (action.do === "click" && action.testid === "fmt-choice-card")
            replays.set(session, Number(action.value ?? "-1"));
        else return false;
        session.bind({
            check: () => {
                applyChoice(session, judgeChoice(step, replays.get(session) ?? null));
            },
        });
        return true;
    },
    sample: {
        format: "choice",
        steps: SAMPLE,
    },
});

export default choice;
