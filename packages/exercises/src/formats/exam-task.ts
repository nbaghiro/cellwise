// Exam-style task: one objective, a small ribbon and the sheet. Any method counts (the ribbon, a
// shortcut or a formula) because only the result is checked, live. The ribbon's actions that change
// workbook state beyond the grid (tables, charts, frozen panes, highlight rules) live here, so the
// content checker can replay a solution that clicks them.
import { parseRange } from "@cellwise/grid/model";
import { datePeriod } from "../checks/conditional";
import type { ChartType, ConditionalRule } from "../core/features";
import { defineFormat } from "../core/format";
import type { ReplayAt } from "../core/format";
import type { StepSession } from "../core/session";
import type { CellInput, ExerciseSheet, SheetSpec } from "../core/sheet";
import { splitRef } from "../core/sheet";
import type { SolutionAction, StepBase } from "../core/types";

export type RibbonTab = "Home" | "Insert" | "Format" | "View";

/** Ribbon actions by id, as RIBBON.action's value names them. */
export type RibbonAction =
    | "bold"
    | "cur"
    | "pct"
    | "int"
    | "fmtcode"
    | "bb"
    | "fill"
    | "sum"
    | "colchart"
    | "linechart"
    | "piechart"
    | "table"
    | RuleAction
    | "freeze";

/** Conditional formatting buttons on the Format tab. Most read the rule box beside them. */
export type RuleAction =
    | "cf"
    | "cfless"
    | "cfequal"
    | "cftext"
    | "cftop"
    | "cfbottom"
    | "cfabove"
    | "cfbelow"
    | "cfdupes"
    | "cfdate"
    | "cfbar"
    | "cfscale"
    | "cficons"
    | "cfclear"
    | "cfnew";

export const RIBBON_TABS: readonly RibbonTab[] = ["Home", "Insert", "Format", "View"];

export interface RibbonButton {
    readonly action: RibbonAction;
    readonly icon: string;
    readonly label: string;
    /** The shortcut that does the same, for the button's tooltip. */
    readonly shortcut?: "bold" | "currency" | "percent" | "number" | "autoSum";
}

export const RIBBON_BUTTONS: Readonly<Record<RibbonTab, readonly RibbonButton[]>> = {
    Home: [
        { action: "bold", icon: "bold", label: "Bold", shortcut: "bold" },
        { action: "cur", icon: "dollar-sign", label: "Currency", shortcut: "currency" },
        { action: "pct", icon: "percent", label: "Percent", shortcut: "percent" },
        { action: "int", icon: "hash", label: "Number", shortcut: "number" },
        { action: "fmtcode", icon: "braces", label: "Custom format" },
        { action: "bb", icon: "square-split-vertical", label: "Bottom border" },
        { action: "fill", icon: "paint-bucket", label: "Fill colour" },
        { action: "sum", icon: "sigma", label: "AutoSum", shortcut: "autoSum" },
    ],
    Insert: [
        { action: "colchart", icon: "chart-column", label: "Column chart" },
        { action: "linechart", icon: "chart-line", label: "Line chart" },
        { action: "piechart", icon: "chart-pie", label: "Pie chart" },
    ],
    Format: [
        { action: "table", icon: "table", label: "Format as table" },
        { action: "cf", icon: "highlighter", label: "Greater than" },
        { action: "cfless", icon: "highlighter", label: "Less than" },
        { action: "cfequal", icon: "highlighter", label: "Equal to" },
        { action: "cftext", icon: "type", label: "Text contains" },
        { action: "cftop", icon: "arrow-down-wide-narrow", label: "Top items" },
        { action: "cfbottom", icon: "arrow-down-0-1", label: "Bottom items" },
        { action: "cfabove", icon: "chevron-right", label: "Above average" },
        { action: "cfbelow", icon: "chevron-left", label: "Below average" },
        { action: "cfdupes", icon: "copy", label: "Duplicate values" },
        { action: "cfdate", icon: "calendar-days", label: "A date occurring" },
        { action: "cfbar", icon: "chart-bar", label: "Data bars" },
        { action: "cfscale", icon: "paint-bucket", label: "Colour scale" },
        { action: "cficons", icon: "gauge", label: "Icon set" },
        { action: "cfclear", icon: "eraser", label: "Clear rules" },
        { action: "cfnew", icon: "plus", label: "New rule" },
    ],
    View: [{ action: "freeze", icon: "panel-top", label: "Freeze top row" }],
};

const CHARTS: Partial<Record<RibbonAction, ChartType>> = {
    colchart: "column",
    linechart: "line",
    piechart: "pie",
};

const asRange = (range: string) => (range.includes(":") ? range : `${range}:${range}`);

/** Whether two ranges share a cell, as Clear rules from selected cells reads it. */
function overlaps(a: string, b: string): boolean {
    const x = parseRange(a.replace(/\$/g, ""));
    const y = parseRange(b.replace(/\$/g, ""));
    return (
        !!x &&
        !!y &&
        x.top <= y.bottom &&
        y.top <= x.bottom &&
        x.left <= y.right &&
        y.left <= x.right
    );
}

/** A threshold as the rule stores it: a number, or a reference such as "=$H$1" as typed. */
const thresholdOf = (text: string): number | string | null => {
    const t = text.trim();
    if (t.startsWith("=")) return t.length > 1 ? t : null;
    const n = Number(t.replace(/[$,]/g, ""));
    return t !== "" && Number.isFinite(n) ? n : null;
};

/** The rule a Format tab button adds, from what the rule box holds; null when the box won't do. */
export function ruleFor(
    action: RuleAction,
    value: string,
): Omit<ConditionalRule, "sheet" | "range"> | null {
    const compare = (operator: "greater" | "less" | "equal") => {
        const v = thresholdOf(value);
        return v === null ? null : { type: "cellIs" as const, operator, values: [v] };
    };
    const count = Math.round(Number(value.trim()) || 10);
    switch (action) {
        case "cf":
            return compare("greater");
        case "cfless":
            return compare("less");
        case "cfequal":
            return compare("equal");
        case "cftext":
            return value.trim()
                ? { type: "text", operator: "contains", values: [value.trim()] }
                : null;
        case "cftop":
            return { type: "top", count };
        case "cfbottom":
            return { type: "bottom", count };
        case "cfabove":
            return { type: "aboveAverage" };
        case "cfbelow":
            return { type: "belowAverage" };
        case "cfdupes":
            return { type: "duplicate" };
        case "cfdate": {
            const period = datePeriod(value);
            return period ? { type: "date", values: [period] } : null;
        }
        case "cfbar":
            return { type: "dataBar" };
        case "cfscale":
            return { type: "colorScale" };
        case "cficons":
            return { type: "iconSet" };
        case "cfclear":
        case "cfnew":
            return null;
    }
}

/** Adds a rule as Excel does: on top of any already on the range. */
export function addRule(sheet: ExerciseSheet, rule: ConditionalRule): void {
    sheet.updateFeatures((f) => ({ ...f, conditional: [...f.conditional, rule] }));
}

/** The ribbon test ids a solution clicks, as RIBBON and CF_RULE name them. */
const RIBBON_IDS = {
    tab: "ribbon-tab",
    action: "ribbon-action",
    threshold: "ribbon-threshold",
    ruleFormula: "cf-rule-formula",
    ruleOk: "cf-rule-ok",
    tableName: "ribbon-table-name",
    codeInput: "format-code-input",
    codeOk: "format-code-ok",
} as const;

interface RibbonReplay {
    readonly step: StepBase;
    box: string;
    formula: string;
    code: string;
    table: string;
    typing: "box" | "formula" | "code" | "table" | null;
    dialog: string | null;
    /** The range the Custom format dialog formats, while it's open. */
    codeOn: string | null;
}

/** Gives every cell in a range a custom number format code, keeping bold. */
export function applyFormatCode(sheet: ExerciseSheet, ref: string, code: string): void {
    const { sheet: name, addrs } = sheet.resolve(ref);
    for (const addr of addrs) {
        const { number: _number, code: _code, ...rest } = sheet.explicitFormat(name, addr);
        sheet.setFormat(name, addr, code ? { ...rest, code } : rest);
    }
}

const ribbonReplays = new WeakMap<StepSession, RibbonReplay>();

/**
 * Plays the ribbon for formats that show it: tab clicks, the rule box, the New rule dialog and
 * the buttons, on the replayed selection. False for anything else.
 */
export function replayRibbon(
    step: StepBase & { readonly threshold?: number },
    action: SolutionAction,
    session: StepSession,
    at: ReplayAt,
): boolean {
    const sheet = session.state.sheet;
    if (!sheet) return false;
    let state = ribbonReplays.get(session);
    if (state?.step !== step) {
        state = {
            step,
            box: String(step.threshold ?? DEFAULT_THRESHOLD),
            formula: "",
            code: "",
            table: "",
            typing: null,
            dialog: null,
            codeOn: null,
        };
        ribbonReplays.set(session, state);
    }
    const { sheet: on, range } = splitRef(at.selection);
    const sheetName = on ?? at.sheet;
    if (action.do === "type" && state.typing) {
        state[state.typing] += action.text;
        // The sheet driver takes the Enter that confirms the Table name box, so rename as it's typed.
        if (state.typing === "table") {
            const from = sheet.tableLook(sheetName, range.split(":")[0] ?? range)?.name;
            if (!from) return false;
            try {
                sheet.engine.renameTable(from, state.table.trim());
                sheet.updateFeatures((f) => f);
            } catch {
                return true;
            }
        }
        return true;
    }
    if (action.do !== "click") return false;
    switch (action.testid) {
        case RIBBON_IDS.tab:
            state.typing = null;
            return true;
        case RIBBON_IDS.threshold:
            // The box selects its contents on focus, so typing replaces them.
            state.box = "";
            state.typing = "box";
            return true;
        case RIBBON_IDS.ruleFormula:
            if (state.dialog === null) return false;
            state.formula = "";
            state.typing = "formula";
            return true;
        case RIBBON_IDS.ruleOk: {
            if (state.dialog === null) return false;
            const target = state.dialog;
            state.dialog = null;
            state.typing = null;
            const formula = state.formula.trim();
            if (!formula) return false;
            addRule(sheet, {
                sheet: sheetName,
                range: asRange(target),
                type: "formula",
                formula: formula.startsWith("=") ? formula : `=${formula}`,
            });
            return true;
        }
        case RIBBON_IDS.tableName:
            // The box selects its contents on focus, so typing replaces the name.
            if (!sheet.tableLook(sheetName, range.split(":")[0] ?? range)) return false;
            state.table = "";
            state.typing = "table";
            return true;
        case RIBBON_IDS.codeInput:
            if (state.codeOn === null) return false;
            state.code = "";
            state.typing = "code";
            return true;
        case RIBBON_IDS.codeOk: {
            const target = state.codeOn;
            if (target === null) return false;
            state.codeOn = null;
            state.typing = null;
            applyFormatCode(sheet, `${sheetName}!${target}`, state.code.trim());
            return true;
        }
        case RIBBON_IDS.action: {
            state.typing = null;
            const value = action.value ?? "";
            if (!isRibbonAction(value)) return false;
            if (value === "fmtcode") {
                state.codeOn = range;
                state.code =
                    sheet.explicitFormat(sheetName, range.split(":")[0] ?? range).code ?? "";
                return true;
            }
            if (value === "cfnew") {
                state.dialog = range;
                state.formula = "";
                return true;
            }
            return applyRibbon(sheet, value, range, { sheetName, value: state.box });
        }
        default:
            return false;
    }
}

/** The rule box's value before the learner types in it. */
export const DEFAULT_THRESHOLD = 1000;

/**
 * Applies a ribbon action that changes workbook state the grid doesn't hold: a table, a chart, a
 * highlight rule or frozen panes. Returns false for the actions the grid does itself (formats,
 * AutoSum), which the renderer sends to the grid as their shortcut, and for border and fill, which
 * only a format that holds them offers.
 */
export function applyRibbon(
    sheet: ExerciseSheet,
    action: RibbonAction,
    range: string,
    options: {
        readonly sheetName?: string;
        readonly threshold?: number;
        /** What the rule box holds, such as "1000", "=$H$1", "Refund" or "Last 7 days". */
        readonly value?: string;
    } = {},
): boolean {
    const name = options.sheetName ?? sheet.firstSheet;
    const chart = CHARTS[action];
    if (chart) {
        sheet.updateFeatures((f) => ({
            ...f,
            charts: [...f.charts, { sheet: name, type: chart, range: asRange(range) }],
        }));
        return true;
    }
    switch (action) {
        case "table": {
            if (!range.includes(":")) return true;
            for (const t of sheet.engine.tables())
                if (t.sheet === name) sheet.engine.removeTable(t.name);
            const used = new Set(sheet.engine.tables().map((t) => t.name.toUpperCase()));
            let n = 1;
            while (used.has(`TABLE${String(n)}`)) n++;
            sheet.engine.addTable(`Table${String(n)}`, name, range);
            sheet.updateFeatures((f) => f);
            return true;
        }
        case "freeze": {
            const frozen = (sheet.features().freeze[name]?.rows ?? 0) > 0;
            sheet.updateFeatures((f) => ({
                ...f,
                freeze: {
                    ...f.freeze,
                    [name]: frozen ? { rows: 0, cols: 0 } : { rows: 1, cols: 0 },
                },
            }));
            return true;
        }
        case "cfclear": {
            const target = asRange(range);
            sheet.updateFeatures((f) => ({
                ...f,
                conditional: f.conditional.filter(
                    (r) => !(r.sheet === name && overlaps(r.range, target)),
                ),
            }));
            return true;
        }
        case "cfnew":
            return true;
        case "cf":
        case "cfless":
        case "cfequal":
        case "cftext":
        case "cftop":
        case "cfbottom":
        case "cfabove":
        case "cfbelow":
        case "cfdupes":
        case "cfdate":
        case "cfbar":
        case "cfscale":
        case "cficons": {
            const rule = ruleFor(action, options.value ?? String(options.threshold ?? 0));
            if (!rule) return false;
            addRule(sheet, { sheet: name, range: asRange(range), ...rule });
            return true;
        }
        case "bold":
        case "cur":
        case "pct":
        case "int":
        case "fmtcode":
        case "bb":
        case "fill":
        case "sum":
        case "colchart":
        case "linechart":
        case "piechart":
            return false;
    }
}

export interface ExamTaskStep extends StepBase {
    /** The exam objective, such as "2.2 Format cells and ranges". */
    readonly objective: string;
    /** Ribbon tabs in order; all four when left out. */
    readonly tabs?: readonly RibbonTab[];
    /** The starting threshold in the highlight rule box. */
    readonly threshold?: number;
}

export function isRibbonAction(value: string): value is RibbonAction {
    return RIBBON_TABS.some((t) => RIBBON_BUTTONS[t].some((b) => b.action === value));
}

/** The reference's orders sheet: Order, Region, Rep, Amount and Size over A1:E9. */
export const ORDERS: Readonly<Record<string, CellInput>> = (() => {
    const regions = ["North", "South", "East", "West"];
    const reps = ["Ana", "Ben", "Chen", "Dee"];
    const amounts = [420, 1280, 315, 760, 2140, 95, 640, 1875];
    const cells: Record<string, CellInput> = {
        A1: "Order",
        B1: "Region",
        C1: "Rep",
        D1: "Amount",
        E1: "Size",
    };
    amounts.forEach((v, i) => {
        const r = String(i + 2);
        cells[`A${r}`] = `SO-${String(1041 + i)}`;
        cells[`B${r}`] = regions[(i * 3) % 4] ?? "";
        cells[`C${r}`] = reps[(i * 5) % 4] ?? "";
        cells[`D${r}`] = v;
    });
    return cells;
})();

export const ORDERS_SHEET: SheetSpec = {
    cells: ORDERS,
    rows: 11,
    cols: 6,
    widths: { A: 86, B: 76, C: 70, D: 90, E: 70, F: 80 },
    locked: ["A1:C9", "D1", "E1"],
    headers: ["A1:E1"],
    start: "D2",
};

const replayRange = (step: StepBase, action: SolutionAction): string | null => {
    const list = step.solution ?? [];
    const at = list.indexOf(action);
    for (let i = (at < 0 ? list.length : at) - 1; i >= 0; i--) {
        const a = list[i];
        if (a?.do === "select") return a.range;
        if (a?.do === "enter") return a.cell;
    }
    return step.start ?? null;
};

const SAMPLE_STEPS: readonly ExamTaskStep[] = [
    {
        format: "exam-task",
        title: "Show the amounts as money",
        objective: "2.2 Format cells and ranges",
        task: "Apply the **Currency** number format to cells `D2:D9`.",
        start: "D2",
        checks: [{ kind: "format", cells: "D2:D9", number: "currency" }],
        pass: { lead: "`D2:D9` shows Currency." },
        hints: [
            "Select `D2` to `D9`, then use Currency on the Home tab.",
            "Select `D2`, press [[selectToEdgeDown]], then [[currency]].",
        ],
        solution: [
            { do: "select", range: "D2:D9" },
            { do: "keys", shortcut: "currency" },
        ],
    },
    {
        format: "exam-task",
        title: "Total the orders",
        objective: "4.1 Insert references",
        task: "In cell `D10`, use a function to total the amounts in `D2:D9`.",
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
        hints: ["Select `D10` and press [[autoSum]].", "Type `=SUM(D2:D9)` in `D10`."],
        solution: [{ do: "enter", cell: "D10", text: "=SUM(D2:D9)" }],
    },
    {
        format: "exam-task",
        title: "Make it a table",
        objective: "3.1 Create and format tables",
        task: "Format `A1:E9` as a table.",
        tabs: ["Format", "Home"],
        start: "A1",
        checks: [
            {
                kind: "table",
                range: "A1:E9",
                messages: {
                    missing: {
                        lead: "There's no table yet.",
                        detail: "Select `A1:E9` and use Format as table.",
                    },
                },
            },
        ],
        pass: { lead: "`A1:E9` is a table." },
        hints: ["Select `A1`, press [[selectRegion]] to select the data, then Format as table."],
        solution: [
            { do: "select", range: "A1:E9" },
            { do: "click", testid: "ribbon-action", attr: "data-value", value: "table" },
        ],
    },
    {
        format: "exam-task",
        title: "Chart the amounts",
        objective: "5.1 Create charts",
        task: "Insert a **column** chart of the amounts in `D1:D9`.",
        tabs: ["Insert", "Home"],
        start: "D1",
        checks: [{ kind: "chart", type: "column", range: "D1:D9" }],
        pass: { lead: "Column chart of `D1:D9`." },
        hints: ["Select `D1` to `D9`, then Insert, Column chart."],
        solution: [
            { do: "select", range: "D1:D9" },
            { do: "click", testid: "ribbon-action", attr: "data-value", value: "colchart" },
        ],
    },
    {
        format: "exam-task",
        title: "Keep the headers in view",
        objective: "1.4 Customize options and views",
        task: "Freeze the top row so the headers stay in view as you scroll.",
        tabs: ["View", "Home"],
        start: "A2",
        checks: [
            {
                kind: "freeze",
                rows: 1,
                cols: 0,
                messages: {
                    mismatch: {
                        lead: "The top row isn't frozen.",
                        detail: "Use View, then Freeze top row.",
                    },
                },
            },
        ],
        pass: { lead: "Row 1 stays in view." },
        hints: ["Open the View tab and use Freeze top row."],
        solution: [{ do: "click", testid: "ribbon-action", attr: "data-value", value: "freeze" }],
    },
];

const examTask = defineFormat<ExamTaskStep>({
    id: "exam-task",
    label: "Exam task",
    icon: "clipboard-check",
    kicker: "Exam task",
    family: "prove",
    description:
        "One exam objective at a time on a real sheet. The ribbon, a shortcut or a formula all count; only the result is checked.",
    idle: () => "Do the task in the sheet. It's checked as soon as the result matches.",
    validate(step) {
        const problems: string[] = [];
        if (!step.objective.trim()) problems.push("An exam task needs its objective");
        if (!step.checks?.length) problems.push("An exam task needs at least one check");
        return problems;
    },
    replay(step, action, session, at) {
        if (replayRibbon(step, action, session, at)) return true;
        if (action.do !== "click" || !action.value || !isRibbonAction(action.value)) return false;
        const sheet = session.state.sheet;
        const range = replayRange(step, action);
        if (!sheet || !range) return false;
        return applyRibbon(sheet, action.value, range, {
            ...(step.threshold === undefined ? {} : { threshold: step.threshold }),
        });
    },
    sample: { format: "exam-task", sheet: ORDERS_SHEET, steps: SAMPLE_STEPS },
});

export default examTask;
