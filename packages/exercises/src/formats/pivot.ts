// Pivot it: a field list, four areas and a live PivotTable over a source table. Fields go into
// Rows, Columns, Values and Filters until the table answers a question, then the learner picks the
// answer it shows. The table must hold the value and the groups the question needs, so a lucky
// guess with the wrong table fails.
import { defineFormat } from "../core/format";
import type { StepSession } from "../core/session";
import type { Message, RichText } from "../core/text";
import type { SolutionAction, StepBase } from "../core/types";

export type PivotZone = "filter" | "cols" | "rows" | "vals";

export type PivotRecord = Readonly<Record<string, string | number>>;

export interface PivotLayout {
    readonly rows: readonly string[];
    readonly cols: readonly string[];
    readonly vals: readonly string[];
    readonly filter: readonly string[];
}

export const EMPTY_LAYOUT: PivotLayout = { rows: [], cols: [], vals: [], filter: [] };

export interface PivotNeeds {
    /** The number field Values must total. */
    readonly value: string;
    /** The fields that must group the table, in Rows, Columns or Filters. */
    readonly dims: readonly string[];
    /** Why each grouping field is needed. */
    readonly dimWhy: Readonly<Record<string, RichText>>;
    /** A value the filter field must be set to, such as "Q2". */
    readonly filter?: { readonly field: string; readonly value: string };
}

export interface PivotStep extends StepBase {
    readonly source: readonly PivotRecord[];
    /** The source's fields, in the order the field list shows them. */
    readonly fields: readonly string[];
    readonly question: RichText;
    readonly options: readonly string[];
    readonly answer: string;
    readonly needs: PivotNeeds;
    /** The detail under a pass. */
    readonly done?: Message;
}

/** True for fields whose values are numbers, which go to Values when ticked. */
export const isNumeric = (step: PivotStep, field: string) =>
    step.source.some((r) => typeof r[field] === "number");

/** Moves a field into a zone, or out of every zone when zone is null. */
export function place(layout: PivotLayout, field: string, zone: PivotZone | null): PivotLayout {
    const without = (list: readonly string[]) => list.filter((f) => f !== field);
    const next: PivotLayout = {
        rows: without(layout.rows),
        cols: without(layout.cols),
        vals: without(layout.vals),
        filter: without(layout.filter),
    };
    return zone ? { ...next, [zone]: [...next[zone], field] } : next;
}

/** The zone a field sits in, or null. */
export function zoneOf(layout: PivotLayout, field: string): PivotZone | null {
    for (const zone of ["rows", "cols", "vals", "filter"] as const)
        if (layout[zone].includes(field)) return zone;
    return null;
}

/** Where ticking a field sends it: numbers to Values, text to Rows, or Columns if Rows is taken. */
export function tickZone(step: PivotStep, layout: PivotLayout, field: string): PivotZone {
    if (isNumeric(step, field)) return "vals";
    return layout.rows.length ? "cols" : "rows";
}

export interface PivotTable {
    readonly value: string;
    readonly rowField: string | null;
    readonly colField: string | null;
    readonly rowKeys: readonly string[];
    readonly colKeys: readonly string[];
    /** Totals by row key, then column key ("" with no column field). */
    readonly cells: ReadonlyMap<string, ReadonlyMap<string, number>>;
    readonly rowTotals: ReadonlyMap<string, number>;
    readonly colTotals: ReadonlyMap<string, number>;
    readonly total: number;
    readonly max: number;
}

/** Sums the value field by the first row and column fields, after the filters. */
export function pivotTable(
    step: PivotStep,
    layout: PivotLayout,
    filters: Readonly<Record<string, string>>,
): PivotTable | null {
    const value = layout.vals[0];
    if (!value) return null;
    const data = step.source.filter((r) =>
        layout.filter.every((f) => {
            const want = filters[f];
            return !want || want === "All" || String(r[f]) === want;
        }),
    );
    const rowField = layout.rows[0] ?? null;
    const colField = layout.cols[0] ?? null;
    const keys = (field: string | null) =>
        field ? [...new Set(data.map((r) => String(r[field])))] : [""];
    const rowKeys = keys(rowField);
    const colKeys = keys(colField);
    const cells = new Map<string, Map<string, number>>();
    const rowTotals = new Map<string, number>();
    const colTotals = new Map<string, number>();
    let total = 0;
    for (const r of data) {
        const rk = rowField ? String(r[rowField]) : "";
        const ck = colField ? String(r[colField]) : "";
        const v = Number(r[value]) || 0;
        const line = cells.get(rk) ?? new Map<string, number>();
        line.set(ck, (line.get(ck) ?? 0) + v);
        cells.set(rk, line);
        rowTotals.set(rk, (rowTotals.get(rk) ?? 0) + v);
        colTotals.set(ck, (colTotals.get(ck) ?? 0) + v);
        total += v;
    }
    let max = -Infinity;
    for (const line of cells.values()) for (const v of line.values()) max = Math.max(max, v);
    return { value, rowField, colField, rowKeys, colKeys, cells, rowTotals, colTotals, total, max };
}

export interface PivotVerdict {
    readonly ok: boolean;
    readonly message: Message;
}

/** Judges the table first, then the picked answer. */
export function judgePivot(
    step: PivotStep,
    layout: PivotLayout,
    filters: Readonly<Record<string, string>>,
    answer: string | null,
): PivotVerdict {
    const { needs } = step;
    if (!layout.vals.includes(needs.value))
        return {
            ok: false,
            message: {
                lead: `The PivotTable doesn't total ${needs.value} yet.`,
                detail: `Drag ${needs.value} into Values.`,
            },
        };
    const grouped = new Set([...layout.rows, ...layout.cols, ...layout.filter]);
    const missing = needs.dims.find((d) => !grouped.has(d));
    if (missing)
        return {
            ok: false,
            message: {
                lead: `${missing} isn't in the PivotTable.`,
                detail: needs.dimWhy[missing] ?? `Add ${missing} to the table.`,
            },
        };
    const f = needs.filter;
    if (f) {
        const filtered = layout.filter.includes(f.field) && filters[f.field] === f.value;
        const split = layout.rows.includes(f.field) || layout.cols.includes(f.field);
        if (!filtered && !split)
            return {
                ok: false,
                message: {
                    lead: `The totals include every ${f.field.toLowerCase()}.`,
                    detail: `Put ${f.field} in Filters and choose ${f.value}.`,
                },
            };
    }
    if (!answer)
        return {
            ok: false,
            message: { lead: "The table is right.", detail: "Now pick the answer it shows." },
        };
    if (answer === step.answer) return { ok: true, message: step.done ?? { lead: "Right." } };
    return {
        ok: false,
        message: {
            lead: `${answer} isn't the highest.`,
            detail: `Read the ${needs.value} column for each ${(needs.dims[0] ?? "group").toLowerCase()}. The largest is shaded.`,
        },
    };
}

/** The seeded generator the reference uses, so the sample's numbers match it. */
function seeded(seed: number): () => number {
    let s = seed >>> 0 || 1;
    return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const PRICE: Readonly<Record<string, number>> = { Laptops: 1100, Monitors: 240, Docks: 160 };

/** 24 rows of sales: four regions, three products, two quarters, units and revenue. */
export const SAMPLE_SALES: readonly PivotRecord[] = (() => {
    const r = seeded(77);
    const rows: PivotRecord[] = [];
    for (const region of ["North", "South", "East", "West"])
        for (const product of ["Laptops", "Monitors", "Docks"])
            for (const quarter of ["Q1", "Q2"]) {
                const units =
                    20 +
                    Math.round(r() * 60) +
                    (region === "East" && product === "Laptops" ? 40 : 0);
                rows.push({
                    Region: region,
                    Product: product,
                    Quarter: quarter,
                    Units: units,
                    Revenue: units * (PRICE[product] ?? 0),
                });
            }
    return rows;
})();

function topProduct(quarter: string): string {
    const totals = new Map<string, number>();
    for (const r of SAMPLE_SALES)
        if (r["Quarter"] === quarter) {
            const p = String(r["Product"]);
            totals.set(p, (totals.get(p) ?? 0) + Number(r["Units"]));
        }
    return [...totals].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

const FIELDS = ["Region", "Product", "Quarter", "Units", "Revenue"];

const SAMPLE_STEPS: readonly PivotStep[] = [
    {
        format: "pivot",
        title: "Best region for laptops",
        task: "Build a PivotTable that answers the question, then pick the answer it shows.",
        concept:
            "Rows and Columns split the data into groups. Values adds up a number for each group. Filters remove rows before anything is added.",
        source: SAMPLE_SALES,
        fields: FIELDS,
        question: "Which region earned the most from laptops?",
        options: ["North", "South", "East", "West"],
        answer: "East",
        needs: {
            value: "Revenue",
            dims: ["Region", "Product"],
            dimWhy: {
                Region: "The question compares regions. Put Region in Rows.",
                Product: "You need laptops on their own. Put Product in Columns.",
            },
        },
        hints: [
            "You need revenue, split by region and by product.",
            "Rows: Region. Columns: Product. Values: Revenue.",
        ],
        done: {
            lead: "East, with the most laptop revenue.",
            detail: "Read down the Laptops column; the shaded cell is the largest.",
        },
    },
    {
        format: "pivot",
        title: "Second quarter units",
        task: "Change the PivotTable so it only counts the second quarter, then read off the answer.",
        source: SAMPLE_SALES,
        fields: FIELDS,
        question: "Which product sold the most units in Q2?",
        options: ["Laptops", "Monitors", "Docks"],
        answer: topProduct("Q2"),
        needs: {
            value: "Units",
            dims: ["Product"],
            filter: { field: "Quarter", value: "Q2" },
            dimWhy: { Product: "The question compares products. Put Product in Rows." },
        },
        hints: [
            "Filter to Q2 first, then total units by product.",
            "Filters: Quarter set to Q2. Rows: Product. Values: Units.",
        ],
        done: { lead: "Right.", detail: "The filter removed Q1 rows before summing." },
    },
];

const ZONE_KEYS: Readonly<Record<string, PivotZone>> = {
    r: "rows",
    c: "cols",
    v: "vals",
    f: "filter",
};

interface PivotReplay {
    readonly step: PivotStep;
    layout: PivotLayout;
    filters: Record<string, string>;
    /** The focused field chip, which R, C, V and F move. */
    focus: string | null;
    /** The filter dropdown that's open, which typing chooses a value in. */
    open: string | null;
    answer: string | null;
}

const replays = new WeakMap<StepSession, PivotReplay>();

/** Plays the field list, the zone keys, the filter dropdown and the answer as the renderer does. */
function replayPivot(step: PivotStep, action: SolutionAction, session: StepSession): boolean {
    let state = replays.get(session);
    if (state?.step !== step) {
        state = { step, layout: EMPTY_LAYOUT, filters: {}, focus: null, open: null, answer: null };
        replays.set(session, state);
        const tracked = state;
        session.bind({
            check: () => {
                const v = judgePivot(step, tracked.layout, tracked.filters, tracked.answer);
                if (v.ok) session.pass(v.message);
                else session.fail(v.message);
            },
        });
    }
    if (action.do === "click") {
        const value = action.value ?? "";
        switch (action.testid) {
            case "fmt-pivot-field-check": {
                const zone = zoneOf(state.layout, value)
                    ? null
                    : tickZone(step, state.layout, value);
                state.layout = place(state.layout, value, zone);
                return true;
            }
            case "fmt-pivot-field":
                state.focus = value;
                return true;
            case "fmt-pivot-quarter-filter":
                state.open = value;
                return true;
            case "fmt-pivot-answer":
                state.answer = value;
                return true;
            default:
                return false;
        }
    }
    if (action.do === "type" && state.open) {
        state.filters = { ...state.filters, [state.open]: action.text };
        return true;
    }
    if (action.do === "press") {
        if (action.key === "Enter" && state.open) {
            state.open = null;
            return true;
        }
        const zone = ZONE_KEYS[action.key.toLowerCase()];
        if (zone && state.focus) {
            state.layout = place(state.layout, state.focus, zone);
            return true;
        }
    }
    return false;
}

const pivot = defineFormat<PivotStep>({
    id: "pivot",
    label: "Pivot it",
    icon: "table-2",
    kicker: "Pivot it",
    family: "apply",
    description:
        "Drag fields into rows, columns, values and filters until the table answers a business question, then read the answer off it.",
    desktopOnly: true,
    live: false,
    idle: () => "Build the PivotTable, then pick the answer it shows.",
    validate: (step) => {
        const problems: string[] = [];
        if (!step.options.includes(step.answer))
            problems.push("The answer isn't one of the options.");
        for (const f of [step.needs.value, ...step.needs.dims])
            if (!step.fields.includes(f)) problems.push(`${f} isn't a field of the source.`);
        return problems;
    },
    replay: replayPivot,
    sample: { format: "pivot", steps: SAMPLE_STEPS },
});

export default pivot;
