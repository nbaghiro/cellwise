import { Grid } from "@cellwise/grid";
import type { CellMark, GridEvent, GridOptions } from "@cellwise/grid";
import "@cellwise/grid/grid.css";
import type { ExerciseSheet, Os, RuleLook } from "@cellwise/exercises";
import { ruleLooks } from "@cellwise/exercises";
import { columnName, parseRange } from "@cellwise/grid/model";
import { createEffect, onCleanup, onMount } from "solid-js";

export interface SheetViewProps {
    readonly sheet: ExerciseSheet;
    readonly os: Os;
    /** Marks by cell, such as the session's { D2: "ok" }. */
    readonly marks?: Readonly<Record<string, CellMark>>;
    /** The active cell at the start; the sheet's own when left out. */
    readonly start?: string;
    /** Every cell locked, for steps that only show a sheet. */
    readonly readOnly?: boolean;
    readonly formulaBar?: boolean;
    readonly statusBar?: boolean;
    readonly fill?: boolean;
    /** Pads the sheet to the size of a real one, so it can fill the room it is given. */
    readonly pad?: boolean;
    readonly onEvent?: (event: GridEvent, grid: Grid) => void;
    readonly onReady?: (grid: Grid) => void;
}

/** The drawn part of a sheet as one range, for locking all of it. */
function wholeSheet(sheet: ExerciseSheet, name: string): string {
    const used = parseRange(sheet.engine.usedRange(name) ?? "A1");
    const rows = Math.max(sheet.spec.rows ?? 0, (used?.bottom ?? 0) + 1, 60);
    const cols = Math.max(sheet.spec.cols ?? 0, (used?.right ?? 0) + 1, 26);
    return `${name}!A1:${columnName(cols - 1)}${String(rows)}`;
}

/**
 * Conditional formatting looks by "Sheet!A1", worked out again on every change to the sheet so
 * the grid's next draw reads the rules as they are.
 */
function watchLooks(sheet: ExerciseSheet): {
    look: (name: string, addr: string) => RuleLook | null;
    stop: () => void;
} {
    let looks = new Map<string, RuleLook>();
    const update = () => {
        const next = new Map<string, RuleLook>();
        const names = new Set(sheet.features().conditional.map((r) => r.sheet));
        for (const name of names)
            for (const [addr, look] of ruleLooks(sheet, name)) next.set(`${name}!${addr}`, look);
        looks = next;
    };
    update();
    const stop = sheet.onChange(update);
    return { look: (name, addr) => looks.get(`${name}!${addr}`) ?? null, stop };
}

/** The grid on an exercise sheet, with the spec's view settings and the session's marks. */
export function SheetView(props: SheetViewProps) {
    let host: HTMLDivElement | undefined;
    let grid: Grid | null = null;

    onMount(() => {
        if (!host) return;
        const { sheet } = props;
        const spec = sheet.spec;
        const start = props.start ?? spec.start;
        const looks = watchLooks(sheet);
        onCleanup(looks.stop);
        const options: GridOptions = {
            decorate: looks.look,
            workbook: sheet,
            os: props.os,
            pad: props.pad ?? false,
            fill: props.fill ?? false,
            ...(spec.rows ? { rows: spec.rows } : {}),
            ...(spec.cols ? { cols: spec.cols } : {}),
            ...(spec.widths ? { widths: spec.widths } : {}),
            ...(spec.headers ? { headers: spec.headers } : {}),
            ...(start ? { start } : {}),
            ...(props.readOnly
                ? { locked: sheet.sheets().map((name) => wholeSheet(sheet, name)) }
                : spec.locked
                  ? { locked: spec.locked }
                  : {}),
            ...(props.formulaBar === undefined ? {} : { formulaBar: props.formulaBar }),
            ...(props.statusBar === undefined ? {} : { statusBar: props.statusBar }),
        };
        const g = new Grid(host, options);
        grid = g;
        const emit = props.onEvent;
        const off = g.on((event) => {
            emit?.(event, g);
        });
        props.onReady?.(g);
        onCleanup(() => {
            off();
            g.destroy();
            grid = null;
        });
    });

    createEffect(() => {
        const marks = props.marks ?? {};
        const g = grid;
        if (!g) return;
        g.clearMarks();
        for (const [cell, mark] of Object.entries(marks)) g.mark(cell, mark);
    });

    return <div class="sheet-view" ref={(el) => (host = el)} />;
}
