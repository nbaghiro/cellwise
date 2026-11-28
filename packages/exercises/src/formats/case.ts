// A case: a timed set of mixed tasks on one theme. It opens with an intro card (where, title, the
// rules and the mix of formats), then each task plays in its own format. There is no pass mark:
// finishing earns the badge like any exercise, and running out of time doesn't fail it.
import type { CellFormat } from "@cellwise/grid/model";
import { defineFormat } from "../core/format";
import type { CellInput, SheetSpec } from "../core/sheet";
import type { ExerciseDefinition, StepBase } from "../core/types";

export interface CaseStep extends StepBase {
    /** A short location line, such as "Formulas!Z1". */
    readonly where: string;
    /** Minutes on the clock. */
    readonly minutes: number;
    readonly text: string;
    /** Rules as [title, detail], shown in a grid. */
    readonly rules: readonly (readonly [string, string])[];
    /** The formats the tasks use, as [label, icon]. */
    readonly mix: readonly (readonly [string, string])[];
}

/** The intro step of a case exercise, if it has one. */
export function caseIntro(exercise: ExerciseDefinition): CaseStep | null {
    const first = exercise.steps[0];
    return first?.format === "case" ? (first as CaseStep) : null;
}

const amounts = [420, 1280, 315, 760, 2140, 95, 640, 1875];
const regions = ["North", "South", "East", "West"];
const reps = ["Ana", "Ben", "Chen", "Dee"];
const cur: CellFormat = { number: "currency" };

function orderRows(): Record<string, CellInput> {
    const cells: Record<string, CellInput> = {};
    amounts.forEach((amount, i) => {
        const r = String(i + 2);
        cells[`A${r}`] = `SO-${String(1041 + i)}`;
        cells[`B${r}`] = regions[(i * 3) % 4] ?? "";
        cells[`C${r}`] = reps[(i * 5) % 4] ?? "";
        cells[`D${r}`] = amount;
    });
    return cells;
}

/** The orders sheet the reference's exam tasks and checkpoint use. */
export const ORDERS_SHEET: SheetSpec = {
    rows: 11,
    cols: 6,
    cells: {
        A1: "Order",
        B1: "Region",
        C1: "Rep",
        D1: "Amount",
        E1: "Size",
        ...orderRows(),
    },
    formats: Object.fromEntries(amounts.map((_, i) => [`D${String(i + 2)}`, cur])),
    widths: { A: 86, B: 76, C: 70, D: 90, E: 70, F: 80 },
    locked: ["A1:E1", "A2:D9"],
    headers: ["A1:E1"],
};

// Steps in other formats: they are written as plain data so this file doesn't depend on them.
const totalOrders = {
    format: "exam-task",
    title: "Total the orders",
    objective: "Formulas, lesson 2",
    task: "In `D10`, total the amounts with a function.",
    sheet: ORDERS_SHEET,
    start: "D10",
    checks: [
        { kind: "formula", cells: "D10", functions: ["SUM"] },
        { kind: "value", cells: "D10", expect: { formula: "=SUM(D2:D9)" } },
    ],
    solution: [{ do: "enter", cell: "D10", text: "=SUM(D2:D9)" }],
} as const;

const labelOrders = {
    format: "exam-task",
    title: "Label each order",
    objective: "Formulas, lesson 6",
    task: "In `E2:E9`, show **High** when the amount is over 500 and **Low** otherwise. Write it once and fill down.",
    sheet: "keep",
    start: "E2",
    checks: [
        {
            kind: "value",
            cells: "E2:E9",
            expect: { formula: '=IF(D2>500,"High","Low")' },
            formula: true,
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Compare that row's amount with 500.",
                },
            },
        },
    ],
    solution: [
        { do: "enter", cell: "E2", text: '=IF(D2>500,"High","Low")' },
        { do: "select", range: "E2:E9" },
        { do: "keys", shortcut: "fillDown" },
    ],
} as const;

const cleanNames = {
    format: "clean",
    title: "Fix the rep names",
    task: "Clean the names into `B`.",
    sheet: {
        rows: 5,
        cols: 2,
        cells: {
            A1: "Rep (raw)",
            B1: "Rep",
            A2: " ana SILVA",
            A3: "BEN okafor ",
            A4: "  chen wei",
        },
        headers: ["A1:B1"],
        locked: ["A1:B1", "A2:A4"],
        widths: { A: 140, B: 140 },
        start: "B2",
    },
    start: "B2",
    src: "A",
    dst: "B",
    formula: "=PROPER(TRIM(A2))",
    checks: [{ kind: "value", cells: "B2:B4", expect: ["Ana Silva", "Ben Okafor", "Chen Wei"] }],
} as const;

const drillKeys = {
    format: "drill",
    title: "Three shortcuts",
    task: "Press each once.",
    items: ["fillDown", "autoSum", "currency"],
    max: 3,
} as const;

const intro: CaseStep = {
    format: "case",
    title: "Formulas case",
    where: "Formulas!Z1",
    minutes: 15,
    text: "Four tasks drawn from the whole Formulas unit: a total, a label filled down, a clean-up and three shortcuts. Hints are off, but feedback still names the cell.",
    rules: [
        ["15 minutes", "The clock is a guide; a case can't run out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["Try again any time", "Your badge stays once earned"],
    ],
    mix: [
        ["Exam task", "clipboard-check"],
        ["Clean", "eraser"],
        ["Drill", "keyboard"],
    ],
};

const kase = defineFormat<CaseStep>({
    id: "case",
    label: "Case",
    icon: "castle",
    kicker: "Case",
    family: "prove",
    description:
        "Mixed tasks on one theme with a clock: each task uses its own format, and there are no hints.",
    checked: false,
    idle: () => "The clock is running. Continue to the first task.",
    validate: (step) => {
        const problems: string[] = [];
        if (!(step.minutes > 0)) problems.push("A case needs minutes on the clock.");
        if (!step.rules.length) problems.push("A case lists its rules.");
        return problems;
    },
    sample: {
        format: "case",
        steps: [{ ...intro, layout: "center" }, totalOrders, labelOrders, cleanNames, drillKeys],
    },
});

export default kase;
