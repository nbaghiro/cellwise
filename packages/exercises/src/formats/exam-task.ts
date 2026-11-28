// Exam-style task: one objective, a small ribbon and the sheet. Any method counts (the ribbon, a
// shortcut or a formula) because only the result is checked, live. The ribbon's actions that change
// workbook state beyond the grid (tables, charts, frozen panes, highlight rules) live here, so the
// content checker can replay a solution that clicks them.
import type { ChartType } from "../core/features";
import { defineFormat } from "../core/format";
import type { CellInput, ExerciseSheet, SheetSpec } from "../core/sheet";
import type { SolutionAction, StepBase } from "../core/types";

export type RibbonTab = "Home" | "Insert" | "Format" | "View";

/** Ribbon actions by id, as RIBBON.action's value names them. */
export type RibbonAction =
    | "bold"
    | "cur"
    | "pct"
    | "int"
    | "bb"
    | "fill"
    | "sum"
    | "colchart"
    | "linechart"
    | "piechart"
    | "table"
    | "cf"
    | "freeze";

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
        { action: "cf", icon: "highlighter", label: "Highlight cells greater than" },
    ],
    View: [{ action: "freeze", icon: "panel-top", label: "Freeze top row" }],
};

const CHARTS: Partial<Record<RibbonAction, ChartType>> = {
    colchart: "column",
    linechart: "line",
    piechart: "pie",
};

const asRange = (range: string) => (range.includes(":") ? range : `${range}:${range}`);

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
    options: { readonly sheetName?: string; readonly threshold?: number } = {},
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
        case "cf": {
            const target = asRange(range);
            sheet.updateFeatures((f) => ({
                ...f,
                conditional: [
                    ...f.conditional.filter((r) => !(r.sheet === name && r.range === target)),
                    {
                        sheet: name,
                        range: target,
                        type: "cellIs",
                        operator: "greater",
                        values: [options.threshold ?? 0],
                    },
                ],
            }));
            return true;
        }
        case "bold":
        case "cur":
        case "pct":
        case "int":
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
    replay(step, action, session) {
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
