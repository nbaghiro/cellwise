// The workbook an exercise runs in. ExerciseSheet is the WorkbookPort the grid draws, over our
// engine, plus the feature state the checks read. It can snapshot itself to a SheetSpec, which is
// how checks re-run a sheet with changed inputs without touching the learner's copy.
import { quoteSheet, shiftFormula } from "@cellwise/engine";
import type { Workbook } from "@cellwise/engine";
import { EngineWorkbook, parseRange, rangeLabel } from "@cellwise/grid/model";
import type {
    CalculationMode,
    CellFormat,
    CellRef,
    CellValue,
    EntryEffect,
    NamedRange,
    TableLook,
    WorkbookChange,
    WorkbookPort,
} from "@cellwise/grid/model";
import { withFeatures } from "./features";
import type { SheetFeatures } from "./features";

export type CellInput = string | number | boolean;

export interface SheetPage {
    readonly name: string;
    readonly cells?: Readonly<Record<string, CellInput>>;
    readonly formats?: Readonly<Record<string, CellFormat>>;
}

export interface TableSpec {
    readonly name: string;
    /** The first sheet when left out. */
    readonly sheet?: string;
    /** Including the header row. */
    readonly range: string;
    readonly totals?: boolean;
}

/**
 * A starting workbook. One sheet ("Sheet1") can be written with `cells` and `formats` at the top
 * level; several sheets go in `sheets`. The view settings (size, widths, locked and header cells,
 * the active cell) are passed to the grid as they are.
 */
export interface SheetSpec {
    readonly sheets?: readonly SheetPage[];
    readonly cells?: Readonly<Record<string, CellInput>>;
    readonly formats?: Readonly<Record<string, CellFormat>>;
    /** Defined names: { TaxRate: "Sheet1!$G$1" }, or a range on the first sheet such as "C2:C10". */
    readonly names?: Readonly<Record<string, string>>;
    /** Names scoped to one sheet, by sheet: { Inputs: { Rate: "Inputs!$B$2" } }. */
    readonly sheetNames?: Readonly<Record<string, Readonly<Record<string, string>>>>;
    readonly tables?: readonly TableSpec[];
    /** Rows hidden by hand, by sheet, numbered from 1. */
    readonly hidden?: Readonly<Record<string, readonly number[]>>;
    /** Rows a filter hides, by sheet, numbered from 1. SUBTOTAL leaves these out whatever its code. */
    readonly filtered?: Readonly<Record<string, readonly number[]>>;
    readonly features?: Partial<SheetFeatures>;
    readonly rows?: number;
    readonly cols?: number;
    /** Column widths in pixels by letter, such as { A: 110 }. */
    readonly widths?: Readonly<Record<string, number>>;
    /** Cells the learner can't edit: "A1", "A1:G1" or "Prices!B2". */
    readonly locked?: readonly string[];
    /** Cells drawn as header cells, addressed like `locked`. */
    readonly headers?: readonly string[];
    /** The active cell at the start, such as "D2". */
    readonly start?: string;
}

export interface SheetOptions {
    /** The clock TODAY and NOW read, so checks agree with what the learner saw. */
    readonly now?: Date | number;
    readonly seed?: number;
}

/** A cell, range or "Sheet!range" reference resolved against a workbook. */
export interface ResolvedRef {
    readonly sheet: string;
    readonly range: string;
    readonly addrs: readonly string[];
}

const DEFAULT_SHEET = "Sheet1";

export function pagesOf(spec: SheetSpec): readonly SheetPage[] {
    if (spec.sheets?.length) return spec.sheets;
    return [
        {
            name: DEFAULT_SHEET,
            ...(spec.cells ? { cells: spec.cells } : {}),
            ...(spec.formats ? { formats: spec.formats } : {}),
        },
    ];
}

function inputText(input: CellInput): string {
    if (typeof input === "boolean") return input ? "TRUE" : "FALSE";
    return String(input);
}

/** Splits "Sheet 2!B2:C4" or "'My sheet'!B2" into its sheet and range. */
export function splitRef(ref: string): { sheet: string | null; range: string } {
    const bang = ref.lastIndexOf("!");
    if (bang < 0) return { sheet: null, range: ref };
    const sheet = ref.slice(0, bang).replace(/^'|'$/g, "").replace(/''/g, "'");
    return { sheet, range: ref.slice(bang + 1) };
}

export class ExerciseSheet implements WorkbookPort {
    private readonly inner: EngineWorkbook;
    private readonly formats = new Map<string, Map<string, CellFormat>>();
    private readonly hidden = new Map<string, Set<number>>();
    private readonly filtered = new Map<string, Set<number>>();
    private readonly listeners = new Set<(change: WorkbookChange) => void>();
    private featureState: SheetFeatures;

    readonly spec: SheetSpec;
    private readonly options: SheetOptions;

    constructor(spec: SheetSpec = {}, options: SheetOptions = {}) {
        this.spec = spec;
        this.options = options;
        const pages = pagesOf(spec);
        this.inner = new EngineWorkbook({
            sheets: pages.map((p) => ({
                name: p.name,
                cells: Object.fromEntries(
                    Object.entries(p.cells ?? {}).map(([a, v]) => [a, inputText(v)]),
                ),
                formats: p.formats ?? {},
            })),
            ...(options.now === undefined ? {} : { now: options.now }),
            ...(options.seed === undefined ? {} : { seed: options.seed }),
        });
        for (const page of pages) {
            const map = new Map<string, CellFormat>();
            for (const [addr, f] of Object.entries(page.formats ?? {}))
                map.set(addr.toUpperCase(), f);
            this.formats.set(page.name, map);
        }
        const first = pages[0]?.name ?? DEFAULT_SHEET;
        for (const [name, target] of Object.entries(spec.names ?? {}))
            this.inner.engine.defineName(name, nameTarget(target, first));
        for (const [scope, local] of Object.entries(spec.sheetNames ?? {}))
            for (const [name, target] of Object.entries(local))
                this.inner.engine.defineName(name, nameTarget(target, scope), scope);
        for (const t of spec.tables ?? [])
            this.inner.engine.addTable(t.name, t.sheet ?? first, t.range, {
                totals: t.totals ?? false,
            });
        for (const [sheet, rows] of Object.entries(spec.hidden ?? {}))
            for (const row of rows) this.setRowHidden(sheet, row, true);
        for (const [sheet, rows] of Object.entries(spec.filtered ?? {}))
            for (const row of rows) this.setRowFiltered(sheet, row, true);
        this.featureState = withFeatures(spec.features);
        this.inner.onChange((change) => {
            this.emit(change);
        });
    }

    /** The engine underneath, for names, tables, precedents and anything the port leaves out. */
    get engine(): Workbook {
        return this.inner.engine;
    }

    /** The sheet unprefixed references are on: the first one. */
    get firstSheet(): string {
        return this.sheets()[0] ?? DEFAULT_SHEET;
    }

    private emit(change: WorkbookChange): void {
        for (const listener of this.listeners) listener(change);
    }

    // ---------- the port ----------

    sheets(): readonly string[] {
        return this.inner.sheets();
    }

    getInput(sheet: string, addr: string): string {
        return this.inner.getInput(sheet, addr);
    }

    setInput(sheet: string, addr: string, input: string): void {
        this.inner.setInput(sheet, addr, input);
    }

    getValue(sheet: string, addr: string): CellValue {
        return this.inner.getValue(sheet, addr);
    }

    getFormula(sheet: string, addr: string): string | null {
        return this.inner.getFormula(sheet, addr);
    }

    getFormat(sheet: string, addr: string): CellFormat {
        return this.inner.getFormat(sheet, addr);
    }

    setFormat(sheet: string, addr: string, format: CellFormat): void {
        let map = this.formats.get(sheet);
        if (!map) this.formats.set(sheet, (map = new Map<string, CellFormat>()));
        if (Object.keys(format).length === 0) map.delete(addr);
        else map.set(addr, format);
        this.inner.setFormat(sheet, addr, format);
    }

    display(sheet: string, addr: string): string {
        return this.inner.display(sheet, addr);
    }

    usedCells(sheet: string): readonly string[] {
        return this.inner.usedCells(sheet);
    }

    onChange(listener: (change: WorkbookChange) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    batch(write: () => void): void {
        this.inner.batch(write);
    }

    resolveName(name: string): NamedRange | null {
        return this.inner.resolveName(name);
    }

    defineName(name: string, sheet: string, range: string): boolean {
        return this.inner.defineName(name, sheet, range);
    }

    spillSource(sheet: string, addr: string): string | null {
        return this.inner.spillSource(sheet, addr);
    }

    tableLook(sheet: string, addr: string): TableLook | null {
        const at = parseRange(addr);
        if (!at) return null;
        for (const t of this.engine.tables()) {
            const r = t.sheet === sheet ? parseRange(t.range) : null;
            if (!r || at.top < r.top || at.top > r.bottom || at.left < r.left || at.left > r.right)
                continue;
            const header = at.top === r.top;
            const totals = t.totals && at.top === r.bottom;
            return {
                name: t.name,
                header,
                totals,
                band: !header && !totals && (at.top - r.top) % 2 === 1,
            };
        }
        return null;
    }

    afterEntry(sheet: string, addr: string): readonly EntryEffect[] {
        const at = parseRange(addr);
        const input = this.getInput(sheet, addr);
        if (!at || input === "") return [];
        const cell = (row: number, col: number) =>
            rangeLabel({ top: row, left: col, bottom: row, right: col });
        for (const t of this.engine.tables()) {
            const r = t.sheet === sheet ? parseRange(t.range) : null;
            if (!r) continue;
            const last = t.totals ? r.bottom - 1 : r.bottom;
            const resize = (bottom: number, right: number) => {
                this.engine.resizeTable(
                    t.name,
                    rangeLabel({ top: r.top, left: r.left, bottom, right }),
                );
            };
            // A row typed straight under the table joins it and takes its calculated columns.
            if (!t.totals && at.top === r.bottom + 1 && at.left >= r.left && at.left <= r.right) {
                resize(at.top, r.right);
                const out: EntryEffect[] = [];
                for (let c = r.left; c <= r.right; c++) {
                    if (c === at.left || this.getInput(sheet, cell(at.top, c)) !== "") continue;
                    const formula = this.calculated(sheet, r.top + 1, last, c);
                    if (formula !== null)
                        out.push({
                            addr: cell(at.top, c),
                            input: shiftFormula(formula, at.top - r.top - 1, 0),
                        });
                }
                return out;
            }
            // A column typed straight to the right of the table joins it.
            const grows = at.left === r.right + 1 && at.top >= r.top && at.top <= last;
            if (grows) resize(r.bottom, at.left);
            if (
                !grows &&
                (at.top <= r.top || at.top > last || at.left < r.left || at.left > r.right)
            )
                continue;
            // A formula in an otherwise empty column of the table fills the whole column.
            if (!input.startsWith("=")) return [];
            const out: EntryEffect[] = [];
            for (let row = r.top + 1; row <= last; row++) {
                if (row === at.top) continue;
                if (this.getInput(sheet, cell(row, at.left)) !== "") return [];
                out.push({ addr: cell(row, at.left), input: shiftFormula(input, row - at.top, 0) });
            }
            return out;
        }
        return [];
    }

    /** The formula a table column repeats down every data row, or null if it isn't calculated. */
    private calculated(sheet: string, top: number, bottom: number, col: number): string | null {
        let first: string | null = null;
        for (let row = top; row <= bottom; row++) {
            const input = this.getInput(
                sheet,
                rangeLabel({ top: row, left: col, bottom: row, right: col }),
            );
            if (!input.startsWith("=")) return null;
            const base = shiftFormula(input, top - row, 0);
            if (first === null) first = base;
            else if (base !== first) return null;
        }
        return first;
    }

    linkAt(sheet: string, addr: string): string | null {
        return this.inner.linkAt(sheet, addr);
    }

    circularCells(): readonly CellRef[] {
        return this.inner.circularCells();
    }

    moveRange(sheet: string, from: string, toSheet: string, to: string): void {
        this.inner.moveRange(sheet, from, toSheet, to);
    }

    get calculation(): {
        mode(): CalculationMode;
        setMode(mode: CalculationMode): void;
        stale(): boolean;
        recalculate(): void;
    } {
        return this.inner.calculation;
    }

    // ---------- beyond the port ----------

    features(): SheetFeatures {
        return this.featureState;
    }

    /** Replaces the feature state and tells listeners, so live checks re-run. */
    updateFeatures(update: (features: SheetFeatures) => SheetFeatures): void {
        this.featureState = update(this.featureState);
        this.emit({ kind: "all" });
    }

    /** Hides or shows a row, numbered from 1, as Hide does. */
    setRowHidden(sheet: string, row: number, hidden: boolean): void {
        let rows = this.hidden.get(sheet);
        if (!rows) this.hidden.set(sheet, (rows = new Set<number>()));
        if (hidden) rows.add(row);
        else rows.delete(row);
        this.inner.engine.setRowHidden(sheet, row, hidden);
        this.emit({ kind: "all" });
    }

    /** Hides or shows a row, numbered from 1, as a filter does. */
    setRowFiltered(sheet: string, row: number, filtered: boolean): void {
        let rows = this.filtered.get(sheet);
        if (!rows) this.filtered.set(sheet, (rows = new Set<number>()));
        if (filtered) rows.add(row);
        else rows.delete(row);
        this.inner.engine.setRowFiltered(sheet, row, filtered);
        this.emit({ kind: "all" });
    }

    isRowHidden(sheet: string, row: number): boolean {
        return (this.hidden.get(sheet)?.has(row) ?? false) || this.isRowFiltered(sheet, row);
    }

    isRowFiltered(sheet: string, row: number): boolean {
        return this.filtered.get(sheet)?.has(row) ?? false;
    }

    /** The format set on a cell, without the one a typed $ or % implies. */
    explicitFormat(sheet: string, addr: string): CellFormat {
        return this.formats.get(sheet)?.get(addr) ?? {};
    }

    /** Resolves "B2", "B2:D9" or "Sheet2!B2" to its sheet and cell addresses. */
    resolve(ref: string): ResolvedRef {
        const { sheet, range } = splitRef(ref);
        const parsed = parseRange(range.replace(/\$/g, ""));
        if (!parsed) throw new Error(`Not a cell or range: ${ref}`);
        const on = sheet ?? this.firstSheet;
        const addrs: string[] = [];
        for (let r = parsed.top; r <= parsed.bottom; r++)
            for (let c = parsed.left; c <= parsed.right; c++)
                addrs.push(rangeLabel({ top: r, left: c, bottom: r, right: c }));
        return { sheet: on, range: rangeLabel(parsed), addrs };
    }

    /** A cell's value by reference, such as "B2" or "Prices!C3". */
    value(ref: string): CellValue {
        const { sheet, addrs } = this.resolve(ref);
        const addr = addrs[0];
        return addr ? this.getValue(sheet, addr) : null;
    }

    /** Every cell's current state as a starting workbook, view settings included. */
    snapshot(): SheetSpec {
        const sheets: SheetPage[] = this.sheets().map((name) => {
            const cells: Record<string, string> = {};
            for (const addr of this.usedCells(name)) cells[addr] = this.getInput(name, addr);
            const formats = Object.fromEntries(this.formats.get(name) ?? []);
            return { name, cells, formats };
        });
        const names: Record<string, string> = {};
        const sheetNames: Record<string, Record<string, string>> = {};
        for (const n of this.engine.listNames()) {
            if (n.scope === null) names[n.name] = n.refersTo;
            else (sheetNames[n.scope] ??= {})[n.name] = n.refersTo;
        }
        const hidden: Record<string, number[]> = {};
        for (const [sheet, rows] of this.hidden) if (rows.size) hidden[sheet] = [...rows];
        const filtered: Record<string, number[]> = {};
        for (const [sheet, rows] of this.filtered) if (rows.size) filtered[sheet] = [...rows];
        const { cells: _cells, formats: _formats, ...view } = this.spec;
        return {
            ...view,
            sheets,
            names,
            sheetNames,
            tables: this.engine.tables(),
            hidden,
            filtered,
            features: this.featureState,
        };
    }

    /** An independent copy with the same inputs, formats, names, tables and features. */
    clone(): ExerciseSheet {
        return new ExerciseSheet(this.snapshot(), this.options);
    }
}

function nameTarget(target: string, first: string): string {
    const text = target.startsWith("=") ? target.slice(1) : target;
    const { sheet, range } = splitRef(text);
    const parsed = parseRange(range.replace(/\$/g, ""));
    if (!parsed) return `=${text}`;
    const abs = rangeLabel(parsed).replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");
    return `=${quoteSheet(sheet ?? first)}!${abs}`;
}

/** Creates the live workbook for a step. */
export function createSheet(spec: SheetSpec = {}, options: SheetOptions = {}): ExerciseSheet {
    return new ExerciseSheet(spec, options);
}
