// Chart it: two kinds of step. A pick step asks which of five charts answers a question, with a
// reason for each wrong choice. A build step has the learner select a range and insert a chart;
// the type and the range are checked, and the labels and header must be in the range so the axis
// and the series come out named.
import type { CellValue } from "@cellwise/grid/model";
import { columnName, parseRange, rangeLabel } from "@cellwise/grid/model";
import { defineFormat } from "../core/format";
import type { ReplayAt } from "../core/format";
import type { StepSession } from "../core/session";
import type { ExerciseSheet } from "../core/sheet";
import type { Message, RichText } from "../core/text";
import type { SolutionAction, StepBase } from "../core/types";
import { valueText } from "../core/values";

export type PickChart = "column" | "line" | "pie" | "scatter" | "bar";

/** The five charts a pick step offers, in key order 1 to 5. */
export const PICK_CHARTS: readonly {
    readonly type: PickChart;
    readonly icon: string;
    readonly label: string;
    readonly use: string;
}[] = [
    { type: "column", icon: "chart-column", label: "Column", use: "Compare a few categories" },
    { type: "line", icon: "chart-line", label: "Line", use: "Show change over time" },
    { type: "pie", icon: "chart-pie", label: "Pie", use: "Parts of one whole" },
    {
        type: "scatter",
        icon: "chart-scatter",
        label: "Scatter",
        use: "Relationship between two numbers",
    },
    { type: "bar", icon: "chart-bar", label: "Bar", use: "Long category names, ranked" },
];

/** The chart types a build step can switch between. */
export const BUILD_CHARTS: readonly PickChart[] = ["column", "line", "pie"];

export interface ChartStep extends StepBase {
    readonly mode: "pick" | "build";
    /** Pick: the question the chart should answer. */
    readonly question?: RichText;
    /** Pick: a small preview of the data, header row first. */
    readonly preview?: readonly (readonly string[])[];
    /** Pick: the right chart. */
    readonly answer?: PickChart;
    /** Pick: shown when the right chart is checked. */
    readonly why?: Message;
    /** Pick: what each wrong chart gets. */
    readonly wrong?: Partial<Readonly<Record<PickChart, Message>>>;
    /** Build: the chart type the preview starts on. */
    readonly chartType?: PickChart;
    /** Build: the type the chart must be. */
    readonly answerType?: PickChart;
    /** Build: why the type is wrong. */
    readonly typeWhy?: RichText;
    /** Build: the ranges that pass, such as ["A1:B13", "A2:B13"]. */
    readonly accept?: readonly string[];
    /** Build: the detail under "Line chart of A1:B13." */
    readonly done?: RichText;
}

export interface ChartSeries {
    readonly name: string;
    readonly values: readonly CellValue[];
}

export interface ChartData {
    readonly labels: readonly string[];
    readonly series: readonly ChartSeries[];
    /** The first row named the series. */
    readonly headRow: boolean;
    /** The first column labelled the axis. */
    readonly labelColumn: boolean;
}

/** A range as one cell or "A1:B13", whichever reads naturally. */
export function rangeText(range: string): string {
    const parsed = parseRange(range);
    return parsed ? rangeLabel(parsed) : range;
}

/**
 * The series a range makes, as Excel reads it: a text first row names the series, and a text
 * first column labels the axis.
 */
export function seriesFrom(sheet: ExerciseSheet, range: string): ChartData {
    const p = parseRange(range) ?? { top: 0, left: 0, bottom: 0, right: 0 };
    const name = sheet.firstSheet;
    const v = (r: number, c: number) => sheet.getValue(name, `${columnName(c)}${String(r + 1)}`);
    const headRow = typeof v(p.top, p.right) === "string";
    const labelColumn = typeof v(p.bottom, p.left) === "string" && p.right > p.left;
    const r0 = p.top + (headRow ? 1 : 0);
    const c0 = p.left + (labelColumn ? 1 : 0);
    const labels: string[] = [];
    for (let r = r0; r <= p.bottom; r++)
        labels.push(labelColumn ? valueText(v(r, p.left)) : String(r - r0 + 1));
    const series: ChartSeries[] = [];
    for (let c = c0; c <= p.right; c++)
        series.push({
            name: headRow ? valueText(v(p.top, c)) : `Series ${String(c - c0 + 1)}`,
            values: labels.map((_, i) => v(r0 + i, c)),
        });
    return { labels, series, headRow, labelColumn };
}

export interface ChartVerdict {
    readonly ok: boolean;
    readonly message: Message;
}

/** Judges a pick. */
export function judgePick(step: ChartStep, picked: PickChart): ChartVerdict {
    if (picked === step.answer) return { ok: true, message: step.why ?? { lead: "Right." } };
    return {
        ok: false,
        message: step.wrong?.[picked] ?? {
            lead: `A ${picked} chart makes this harder to read.`,
            detail: "Think about what the question compares.",
        },
    };
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Judges an inserted chart of the given type over the given range. */
export function judgeChart(
    step: ChartStep,
    sheet: ExerciseSheet,
    type: PickChart,
    range: string,
): ChartVerdict {
    const accept = (step.accept ?? []).map(rangeText);
    const at = rangeText(range);
    if (step.answerType && type !== step.answerType)
        return {
            ok: false,
            message: { lead: `A ${type} chart.`, detail: step.typeWhy ?? "" },
        };
    if (!accept.includes(at)) {
        const data = seriesFrom(sheet, at);
        if (!data.labelColumn)
            return {
                ok: false,
                message: {
                    lead: `The chart reads ${at}, with no month labels.`,
                    detail: "Include column A so the axis says Jan to Dec.",
                },
            };
        if (data.series.length > 1)
            return {
                ok: false,
                message: {
                    lead: `The chart reads ${at}.`,
                    detail: `That plots ${String(data.series.length)} series. This question needs revenue only.`,
                },
            };
        return {
            ok: false,
            message: {
                lead: `The chart reads ${at}.`,
                detail: "Include the header row and all twelve months.",
            },
        };
    }
    const lead = `${titleCase(type)} chart of ${at}.`;
    return { ok: true, message: step.done ? { lead, detail: step.done } : { lead } };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const revenue = (i: number) => 18000 + i * 1400 + (i % 3) * 2200 - (i === 7 ? 6000 : 0);

const monthCells: Record<string, string | number> = { A1: "Month", B1: "Revenue", C1: "Orders" };
MONTHS.forEach((m, i) => {
    const row = String(i + 2);
    monthCells[`A${row}`] = m;
    monthCells[`B${row}`] = revenue(i);
    monthCells[`C${row}`] = 210 + i * 9;
});

const SAMPLE_STEPS: readonly ChartStep[] = [
    {
        format: "chart",
        mode: "pick",
        title: "Pick the chart",
        task: "Your manager asks how revenue moved through the year. Which chart answers that best?",
        question: "How did monthly revenue change from January to December?",
        preview: [
            ["Month", "Revenue"],
            ["Jan", "$18,000"],
            ["Feb", "$21,600"],
            ["…", "…"],
            ["Dec", "$37,800"],
        ],
        answer: "line",
        why: {
            lead: "Line.",
            detail: "Twelve points in order over time read best as one continuous line. The August dip stands out.",
        },
        wrong: {
            column: {
                lead: "Columns work, but twelve bars make the trend harder to follow.",
                detail: "The question is about change over time.",
            },
            pie: {
                lead: "A pie shows parts of one total.",
                detail: "Months aren't shares of anything here.",
            },
            scatter: {
                lead: "Scatter compares two numbers.",
                detail: "Months are a sequence, not a measurement.",
            },
            bar: {
                lead: "Horizontal bars suit ranked categories with long names.",
                detail: "Time reads left to right.",
            },
        },
        hints: ['The question says "change" and "from January to December". That\'s time.'],
    },
    {
        format: "chart",
        mode: "build",
        title: "Build it",
        task: "Select the months and revenue, including the header, and insert a line chart.",
        sheet: {
            rows: 14,
            cols: 3,
            widths: { A: 80, B: 112, C: 96 },
            cells: monthCells,
            formats: Object.fromEntries(
                MONTHS.map((_, i) => [`B${String(i + 2)}`, { number: "currency" }]),
            ),
            headers: ["A1", "B1", "C1"],
            locked: ["A1:C13"],
            start: "A1",
        },
        chartType: "column",
        answerType: "line",
        typeWhy: "You picked a line chart in the last step. Switch the chart type to Line.",
        accept: ["A1:B13", "A2:B13"],
        done: "The header names the series and column A labels the axis.",
        hints: [
            "The chart needs the labels and the values, plus the header so the series has a name.",
            "Select `A1:B13` with [[selectRegion]] or Shift and the arrows, then insert.",
        ],
        keys: [
            ["Select the region", "[[selectRegion]]"],
            ["Extend the selection", "Shift+→"],
            ["Insert default chart", "[[insertChart]]"],
        ],
    },
];

export const isPickChart = (v: string | undefined): v is PickChart =>
    PICK_CHARTS.some((c) => c.type === v);

/** A chart step being replayed: the pick so far, or the type the build stage is on. */
const replays = new WeakMap<
    StepSession,
    { step: ChartStep; pick: PickChart | null; type: PickChart; built: string | null }
>();

function replayChart(
    step: ChartStep,
    action: SolutionAction,
    session: StepSession,
    at: ReplayAt,
): boolean {
    const sheet = session.state.sheet;
    let state = replays.get(session);
    if (state?.step !== step) {
        state = { step, pick: null, type: step.chartType ?? "column", built: null };
        replays.set(session, state);
        const tracked = state;
        session.bind({
            check: () => {
                const verdict =
                    step.mode === "pick"
                        ? tracked.pick
                            ? judgePick(step, tracked.pick)
                            : { ok: false, message: { lead: "Pick a chart." } }
                        : tracked.built && sheet
                          ? judgeChart(step, sheet, tracked.type, tracked.built)
                          : { ok: false, message: { lead: "Insert a chart." } };
                if (verdict.ok) session.pass(verdict.message);
                else session.fail(verdict.message);
            },
        });
    }
    if (step.mode === "pick") {
        let picked: PickChart | undefined;
        if (action.do === "press" && /^[1-5]$/.test(action.key))
            picked = PICK_CHARTS[Number(action.key) - 1]?.type;
        else if (
            action.do === "click" &&
            action.testid === "fmt-chart-pick" &&
            isPickChart(action.value)
        )
            picked = action.value;
        if (!picked) return false;
        state.pick = picked;
        return true;
    }
    if (action.do === "click" && action.testid === "fmt-chart-type" && isPickChart(action.value)) {
        state.type = action.value;
        return true;
    }
    if (action.do === "keys" && action.shortcut === "insertChart" && sheet) {
        const range = rangeText(at.selection);
        state.built = range;
        const type = state.type;
        sheet.updateFeatures((f) => ({ ...f, charts: [{ sheet: at.sheet, type, range }] }));
        return true;
    }
    return false;
}

const chart = defineFormat<ChartStep>({
    id: "chart",
    label: "Chart it",
    icon: "chart-column",
    kicker: "Chart it",
    family: "apply",
    description:
        "Choose the chart that answers the question, then select the right range so the axis and series come out correctly.",
    live: false,
    idle: (step) =>
        step.mode === "pick"
            ? "Pick a chart with the mouse or keys 1 to 5."
            : "Select the data, then press Insert chart.",
    validate: (step) => {
        if (step.mode === "pick")
            return step.answer && step.question
                ? []
                : ["A pick step needs a question and an answer."];
        return step.answerType && step.accept?.length
            ? []
            : ["A build step needs the chart type and the ranges that pass."];
    },
    replay: replayChart,
    sample: { format: "chart", steps: SAMPLE_STEPS },
});

export default chart;
