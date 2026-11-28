// A small ribbon over an exercise sheet: Home (bold, number formats, border, fill, AutoSum),
// Insert (charts), Format (table, highlight rule) and View (freeze). Buttons act on the grid's
// selection and write through the ExerciseSheet, so checks see the same result as a shortcut.
import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import type { ChartType, ExerciseSheet, Os, ShortcutId } from "@cellwise/exercises";
import { shortcutLabel } from "@cellwise/exercises";
import type { Grid } from "@cellwise/grid";
import type { CellFormat } from "@cellwise/grid/model";
import { addressesIn, parseRange, rangeLabel } from "@cellwise/grid/model";
import { createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { RIBBON } from "../../testids";
import { Svg } from "../../ui/svg";
import "./ribbon.css";

export type RibbonTab = "Home" | "Insert" | "Format" | "View";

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

interface ButtonSpec {
    readonly id: RibbonAction;
    readonly icon: IconName;
    readonly label: string;
    readonly keys?: ShortcutId;
}

const BUTTONS: Readonly<Record<RibbonTab, readonly ButtonSpec[]>> = {
    Home: [
        { id: "bold", icon: "type", label: "Bold", keys: "bold" },
        { id: "cur", icon: "calculator", label: "Currency", keys: "currency" },
        { id: "pct", icon: "percent", label: "Percent", keys: "percent" },
        { id: "int", icon: "hash", label: "Number", keys: "number" },
        { id: "bb", icon: "minus", label: "Bottom border" },
        { id: "fill", icon: "square", label: "Fill colour" },
        { id: "sum", icon: "sigma", label: "AutoSum", keys: "autoSum" },
    ],
    Insert: [
        { id: "colchart", icon: "chart-column", label: "Column chart" },
        { id: "linechart", icon: "chart-line", label: "Line chart" },
        { id: "piechart", icon: "chart-pie", label: "Pie chart" },
    ],
    Format: [
        { id: "table", icon: "table", label: "Format as table" },
        { id: "cf", icon: "highlighter", label: "Highlight cells greater than" },
    ],
    View: [{ id: "freeze", icon: "panel-top", label: "Freeze top row" }],
};

/** The highlight rule's threshold when the step doesn't give one. */
const DEFAULT_THRESHOLD = 1000;

const CHARTS: Partial<Record<RibbonAction, ChartType>> = {
    colchart: "column",
    linechart: "line",
    piechart: "pie",
};

const NUMBERS: Partial<Record<RibbonAction, NonNullable<CellFormat["number"]>>> = {
    cur: "currency",
    pct: "percent",
    int: "integer",
};

export interface RibbonProps {
    readonly grid: Grid;
    readonly sheet: ExerciseSheet;
    readonly os: Os;
    readonly tabs?: readonly RibbonTab[];
    /** The highlight rule's starting threshold on the Format tab. */
    readonly threshold?: number;
    /** Bottom border and fill, which the workbook doesn't hold: the format decides where they go. */
    readonly decorate?: (kind: "border" | "fill", cells: readonly string[]) => void;
    /** Told after every action, with the range it acted on. */
    readonly onAction?: (action: RibbonAction, range: string) => void;
}

/** Writes a format change over every cell of a range. */
function formatRange(
    sheet: ExerciseSheet,
    name: string,
    range: string,
    change: (f: CellFormat) => CellFormat,
): void {
    const parsed = parseRange(range);
    if (!parsed) return;
    sheet.batch(() => {
        for (const addr of addressesIn(parsed))
            sheet.setFormat(name, addr, change(sheet.explicitFormat(name, addr)));
    });
}

/** =SUM over the numbers above the active cell, as AutoSum does. */
function autoSum(sheet: ExerciseSheet, name: string, active: string): void {
    const at = parseRange(active);
    if (!at) return;
    const cell = (row: number) =>
        rangeLabel({ top: row, left: at.left, bottom: row, right: at.left });
    let top = at.top - 1;
    while (top >= 0 && typeof sheet.getValue(name, cell(top)) === "number") top--;
    if (top + 1 > at.top - 1) return;
    sheet.setInput(name, active, `=SUM(${cell(top + 1)}:${cell(at.top - 1)})`);
}

export function Ribbon(props: RibbonProps) {
    const tabs = () => props.tabs ?? (["Home", "Insert", "Format", "View"] as const);
    const [tab, setTab] = createSignal<RibbonTab>(tabs()[0] ?? "Home");
    const grid = untrack(() => props.grid);
    const [selection, setSelection] = createSignal(grid.selection);
    const [threshold, setThreshold] = createSignal(
        untrack(() => String(props.threshold ?? DEFAULT_THRESHOLD)),
    );

    const off = grid.on((event) => {
        if (event.type === "select" || event.type === "cmd") setSelection(grid.selection);
    });
    onCleanup(off);

    const apply = (action: RibbonAction) => {
        const { grid, sheet } = props;
        const name = grid.activeSheet;
        const range = grid.selection;
        const cells = sheet.resolve(`${name}!${range}`).addrs;
        const number = NUMBERS[action];
        const chart = CHARTS[action];
        if (action === "bold") {
            const bold = !(sheet.getFormat(name, grid.activeAddr).bold ?? false);
            formatRange(sheet, name, range, (f) => {
                const { bold: _old, ...rest } = f;
                return bold ? { ...rest, bold: true } : rest;
            });
        } else if (number) formatRange(sheet, name, range, (f) => ({ ...f, number }));
        else if (action === "bb") props.decorate?.("border", cells);
        else if (action === "fill") props.decorate?.("fill", cells);
        else if (action === "sum") autoSum(sheet, name, grid.activeAddr);
        else if (chart)
            sheet.updateFeatures((f) => ({
                ...f,
                charts: [...f.charts, { sheet: name, type: chart, range }],
            }));
        else if (action === "table") {
            const at = sheet.engine.tables().find((t) => t.sheet === name && t.range === range);
            if (!at && cells.length > 1) {
                const n = sheet.engine.tables().length + 1;
                sheet.engine.addTable(`Table${String(n)}`, name, range);
            }
            sheet.updateFeatures((f) => f);
        } else if (action === "freeze")
            sheet.updateFeatures((f) => {
                const { [name]: frozen, ...rest } = f.freeze;
                return { ...f, freeze: frozen ? rest : { ...rest, [name]: { rows: 1, cols: 0 } } };
            });
        else if (action === "cf") {
            const value = Number(threshold()) || 0;
            sheet.updateFeatures((f) => ({
                ...f,
                conditional: [
                    ...f.conditional.filter((r) => !(r.sheet === name && r.range === range)),
                    { sheet: name, range, type: "cellIs", operator: "greater", values: [value] },
                ],
            }));
        }
        props.onAction?.(action, range);
        grid.focus();
    };

    const title = (b: ButtonSpec) =>
        b.keys ? `${b.label} (${shortcutLabel(b.keys, props.os)})` : b.label;

    return (
        <div
            class="ribbon"
            data-testid={RIBBON.root}
            onMouseDown={(e) => {
                // Keep the grid focused, so its selection stays live, except for the threshold box.
                if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
            }}
        >
            <div class="ribbon-tabs" role="tablist" aria-label="Ribbon">
                <For each={tabs()}>
                    {(name) => (
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tab() === name}
                            data-testid={RIBBON.tab}
                            data-value={name}
                            onClick={() => setTab(name)}
                        >
                            {name}
                        </button>
                    )}
                </For>
                <span class="ribbon-sel" data-testid={RIBBON.selection}>
                    {selection()}
                </span>
            </div>
            <div class="ribbon-buttons" role="toolbar" aria-label={`${tab()} tools`}>
                <For each={BUTTONS[tab()]}>
                    {(b) => (
                        <button
                            type="button"
                            data-testid={RIBBON.action}
                            data-value={b.id}
                            title={title(b)}
                            onClick={() => {
                                apply(b.id);
                            }}
                        >
                            <Svg parts={iconParts(b.icon)} />
                            <span>{b.label}</span>
                        </button>
                    )}
                </For>
                <Show when={tab() === "Format"}>
                    <label class="ribbon-threshold">
                        Greater than
                        <input
                            type="number"
                            data-testid={RIBBON.threshold}
                            aria-label="Highlight threshold"
                            value={threshold()}
                            onInput={(e) => setThreshold(e.currentTarget.value)}
                        />
                    </label>
                </Show>
            </div>
        </div>
    );
}
