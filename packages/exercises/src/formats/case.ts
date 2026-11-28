// Case: a timed, multi-part problem at the end of a unit. An intro card sets out the rules and the
// mix of formats, and a clock in the header counts down from the case's minutes. The steps after
// the intro use their own formats. Hints are off, and there's no pass mark: finishing earns the
// badge, and running out of time doesn't fail it.
import { defineFormat } from "../core/format";
import type { RichText } from "../core/text";
import type { ExerciseDefinition, StepBase } from "../core/types";
import { ORDERS_SHEET } from "./exam-task";

export interface CaseIntroStep extends StepBase {
    /** A sheet reference for the setting, such as "Orders!A1". */
    readonly where: string;
    /** The case's minutes, shown on the header clock. */
    readonly minutes: number;
    readonly text: RichText;
    /** Rules as a title and a line each. */
    readonly rules: readonly (readonly [title: string, detail: string])[];
    /** The formats the case mixes, as a label and its icon. */
    readonly mix: readonly (readonly [label: string, icon: string])[];
}

const isIntro = (step: StepBase): step is CaseIntroStep =>
    step.format === "case" && typeof (step as Partial<CaseIntroStep>).minutes === "number";

/** The case's minutes, from its intro card. */
export function caseMinutes(exercise: ExerciseDefinition): number | null {
    const intro = exercise.steps.find(isIntro);
    return intro ? intro.minutes : null;
}

/** Formats a clock reading, such as 9:05. */
export function clockText(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, "0")}`;
}

const SUM_STEP = {
    format: "exam-task",
    title: "Total the orders",
    objective: "Formulas, Add it up",
    task: "In `D10`, total the amounts with a function.",
    start: "D10",
    checks: [
        {
            kind: "formula",
            cells: "D10",
            functions: ["SUM"],
            messages: {
                empty: { lead: "{cell} is empty.", detail: "Select it and write a formula." },
                function: {
                    lead: "{cell} gives the right kind of answer without SUM.",
                    detail: "This task asks for the SUM function.",
                },
            },
        },
        {
            kind: "value",
            cells: "D10",
            expect: { formula: "=SUM(D2:D9)" },
            formula: true,
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "The total should cover D2 to D9.",
                },
            },
        },
    ],
    pass: { lead: "`D10` shows 7525." },
    solution: [{ do: "enter", cell: "D10", text: "=SUM(D2:D9)" }],
} as const;

const LABEL_STEP = {
    format: "exam-task",
    title: "Label each order",
    objective: "Formulas, Make a decision",
    task: "In `E2:E9`, show **High** when the amount is over 500 and **Low** otherwise. Write it once and fill down.",
    start: "E2",
    checks: [
        {
            kind: "value",
            cells: "E2:E9",
            expect: { formula: '=IF(D2>500,"High","Low")' },
            formula: true,
            messages: {
                typed: {
                    lead: "{cell} has no formula.",
                    detail: "Write it once at the top, then fill down.",
                },
                wrong: {
                    lead: "{cell} shows {value}, expected {expected}.",
                    detail: "Compare that row's amount with 500.",
                },
            },
        },
    ],
    pass: { lead: "`E2:E9` is filled." },
    solution: [
        { do: "enter", cell: "E2", text: '=IF(D2>500,"High","Low")' },
        { do: "select", range: "E2:E9" },
        { do: "keys", shortcut: "fillDown" },
    ],
} as const;

const CLEAN_STEP = {
    format: "clean",
    title: "Fix the rep names",
    task: "Clean the names into column `B`.",
    source: "A",
    column: "B",
    problems: "extra spaces and mixed capitals",
    formula: "=PROPER(TRIM(A2))",
    expected: ["Ana Silva", "Ben Okafor", "Chen Wei"],
    sheet: {
        cells: {
            A1: "Rep (raw)",
            B1: "Rep",
            A2: " ana SILVA",
            A3: "BEN okafor ",
            A4: "  chen wei",
        },
        rows: 5,
        cols: 2,
        widths: { A: 200, B: 190 },
        locked: ["A1:B1", "A2:A4"],
        headers: ["A1:B1"],
        start: "B2",
    },
    start: "B2",
    checks: [{ kind: "value", cells: "B2:B4", expect: ["Ana Silva", "Ben Okafor", "Chen Wei"] }],
    pass: { lead: "Column `B` is clean." },
    solution: [
        { do: "enter", cell: "B2", text: "=PROPER(TRIM(A2))" },
        { do: "select", range: "B2:B4" },
        { do: "keys", shortcut: "fillDown" },
    ],
} as const;

const DRILL_STEP = {
    format: "drill",
    title: "Three shortcuts",
    task: "Press each shortcut once.",
    items: ["fill", "sum", "cur"],
    max: 3,
} as const;

const INTRO: CaseIntroStep = {
    format: "case",
    title: "Orders review",
    where: "Orders!A1",
    minutes: 12,
    text: "Four tasks on the orders sheet, with a clock. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["12 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Exam task", "clipboard-check"],
        ["Clean", "eraser"],
        ["Drill", "keyboard"],
    ],
    layout: "center",
};

const caseFormat = defineFormat<CaseIntroStep>({
    id: "case",
    label: "Case",
    icon: "castle",
    kicker: "Case",
    family: "prove",
    description:
        "A timed problem at the end of a unit that mixes the unit's formats. No hints and no pass mark: finish it to earn the badge.",
    checked: false,
    hints: false,
    clock: caseMinutes,
    idle: () => "The clock is running. Continue to the first task.",
    validate(step) {
        const problems: string[] = [];
        if (!isIntro(step)) return ["A case's own step is its intro card, with minutes"];
        if (!(step.minutes > 0)) problems.push("A case needs its minutes");
        if (!step.rules.length) problems.push("A case needs its rules");
        if (!step.mix.length) problems.push("A case needs its mix of formats");
        return problems;
    },
    sample: {
        format: "case",
        sheet: ORDERS_SHEET,
        steps: [INTRO, SUM_STEP, LABEL_STEP, CLEAN_STEP, DRILL_STEP],
    },
});

export default caseFormat;
