import {
    colName,
    formatAddress,
    formatRange,
    MAX_COLS,
    MAX_ROWS,
    parseAddress,
    parseRange,
} from "./address";
import { parseNumberText } from "./coerce";
import type { EvalHost } from "./context";
import { parseDateTimeText, serialFromTime } from "./dates";
import { EvalContext, evaluate } from "./evaluator";
import {
    type BlockMove,
    editFormulaForStructure,
    editSpan,
    moveFormulaRefs,
    normalizeFormula,
    removeSheetFromFormula,
    renameSheetInFormula,
    renameTableInFormula,
    type StructuralEdit,
} from "./formula-text";
import { FUNCTIONS, functionNames } from "./functions";
import { materialize, areaGrid } from "./helpers";
import { type Ast, parse, ParseError, type RefSpec } from "./parser";
import { resolveStructured, type TableDef } from "./tables";
import {
    type Area,
    ArrayValue,
    CellError,
    ERR,
    errorFromCode,
    LambdaValue,
    RefValue,
    type Scalar,
    type Value,
} from "./values";

/** What a person types into a cell, or a typed value. */
export type RawInput = string | number | boolean | null;

/** A number format Excel applies by itself when a value is typed in a recognisable form. */
export type AutoFormat = "percent" | "currency" | "date" | "time" | null;

export interface CellInfo {
    value: Scalar;
    input: RawInput;
    formula: string | null;
    /** The parse error message when the formula couldn't be read. */
    parseError: string | null;
    /** For a cell inside a spill: the address of the formula that spills into it. */
    spillAnchor: string | null;
    /** For a spilling formula: the range its result covers. */
    spillRange: string | null;
    /** Text that would be a number if typed without the apostrophe (or arrived as text). */
    storedAsText: boolean;
    autoFormat: AutoFormat;
}

export interface NameInfo {
    name: string;
    refersTo: string;
    scope: string | null;
}

/**
 * A cell or, from `precedents`, possibly a range: `address` is "B2", "B2:B9", "B:B" or "2:2",
 * without `$` signs, on the sheet named by `sheet`.
 */
export interface CellRef {
    sheet: string;
    address: string;
}

export interface ChangeEvent {
    cells: CellRef[];
}

export interface WorkbookOptions {
    sheets?: string[];
    /** The clock for TODAY and NOW: a Date, or a date serial. Defaults to the time of creation. */
    now?: Date | number;
    /** Seed for RAND, RANDBETWEEN and RANDARRAY, so a check re-run sees the same numbers. */
    seed?: number;
    calculation?: "auto" | "manual";
}

const STALE = 0;
const COMPUTING = 1;
const FRESH = 2;

interface Formula {
    src: string;
    ast: Ast | null;
    parseError: string | null;
    cells: number[];
    ranges: Area[];
    /** What the formula's text names, in order, for `precedents`. */
    reads: { area: Area; spill: boolean }[];
    state: number;
    volatile: boolean;
    result: ArrayValue | null;
    spill: Area | null;
    blocked: Area | null;
}

interface Cell {
    input: RawInput;
    value: Scalar;
    formula: Formula | null;
    autoFormat: AutoFormat;
    storedAsText: boolean;
}

interface Sheet {
    id: number;
    name: string;
    cells: Map<number, Cell>;
    spillOwner: Map<number, number>;
    hidden: Set<number>;
    filtered: Set<number>;
    rows: number;
    cols: number;
}

interface Name {
    name: string;
    refersTo: string;
    ast: Ast | null;
    scope: number | null;
    sheet: number;
}

interface RangeEntry {
    formula: number;
    area: Area;
}

const SHEET_SPAN = 2 ** 34;
const ROW_SPAN = MAX_COLS;
const WIDE = 64;

const key = (sheet: number, r: number, c: number) => sheet * SHEET_SPAN + r * ROW_SPAN + c;
const sheetOf = (k: number) => Math.floor(k / SHEET_SPAN);
const rowOf = (k: number) => Math.floor((k % SHEET_SPAN) / ROW_SPAN);
const colOf = (k: number) => k % ROW_SPAN;
const inArea = (a: Area, s: number, r: number, c: number) =>
    a.sheet === s && r >= a.r1 && r <= a.r2 && c >= a.c1 && c <= a.c2;
const sameArea = (a: Area | null, b: Area | null) =>
    a === b ||
    (!!a &&
        !!b &&
        a.sheet === b.sheet &&
        a.r1 === b.r1 &&
        a.c1 === b.c1 &&
        a.r2 === b.r2 &&
        a.c2 === b.c2);

function sameScalar(a: Scalar, b: Scalar): boolean {
    if (a instanceof CellError || b instanceof CellError) {
        return a instanceof CellError && b instanceof CellError && a.code === b.code;
    }
    return a === b;
}

function mulberry(seed: number): number {
    let t = (seed + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hash(...ns: number[]): number {
    let h = 2166136261;
    for (const n of ns) {
        h ^= n | 0;
        h = Math.imul(h, 16777619);
        h ^= Math.floor(n / 4294967296);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function parseInput(raw: RawInput): {
    value: Scalar;
    autoFormat: AutoFormat;
    storedAsText: boolean;
} {
    if (raw === null || typeof raw === "number" || typeof raw === "boolean") {
        return { value: raw, autoFormat: null, storedAsText: false };
    }
    if (raw.startsWith("'")) {
        const text = raw.slice(1);
        return { value: text, autoFormat: null, storedAsText: parseNumberText(text) !== null };
    }
    const upper = raw.trim().toUpperCase();
    if (upper === "TRUE" || upper === "FALSE") {
        return { value: upper === "TRUE", autoFormat: null, storedAsText: false };
    }
    const err = errorFromCode(raw.trim());
    if (err) return { value: err, autoFormat: null, storedAsText: false };
    const n = parseNumberText(raw);
    if (n !== null) {
        const s = raw.trim();
        let autoFormat: AutoFormat = null;
        if (s.endsWith("%")) autoFormat = "percent";
        else if (s.includes("$")) autoFormat = "currency";
        else if (
            !/^[+-]?[\d,.]+(e[+-]?\d+)?$/i.test(s.replace(/^\((.*)\)$/, "$1")) &&
            parseDateTimeText(s) !== null
        ) {
            autoFormat = /^\d{1,2}:\d/.test(s) ? "time" : "date";
        }
        return { value: n, autoFormat, storedAsText: false };
    }
    return { value: raw, autoFormat: null, storedAsText: false };
}

const NAME_RE = /^[A-Za-z_\\][\w.\\]*$/;

export class Workbook {
    private readonly sheetList: Sheet[] = [];
    private readonly byId = new Map<number, Sheet>();
    private nextSheetId = 0;
    private readonly names = new Map<string, Name>();
    private readonly tableDefs = new Map<string, TableDef>();
    private readonly cellDeps = new Map<number, Set<number>>();
    private readonly rangeIndex = new Map<number, Set<RangeEntry>>();
    private readonly wideRanges = new Set<RangeEntry>();
    private readonly rangeEntries = new Map<number, RangeEntry[]>();
    private readonly volatiles = new Set<number>();
    private readonly blocked = new Map<number, Area>();
    private readonly listeners = new Set<(e: ChangeEvent) => void>();
    private readonly rangeCache = new Map<string, { area: Area; values: ArrayValue }>();
    private readonly stack: number[] = [];
    private readonly circular = new Set<number>();
    private readonly changed = new Set<number>();
    private readonly pending = new Set<number>();
    private volatileFlag = false;
    private randomCalls = 0;
    private generation = 0;
    private readonly seed: number;
    private nowSerial: number;
    private manual: boolean;
    private stale = false;
    private readonly host: EvalHost;

    constructor(options: WorkbookOptions = {}) {
        const now = options.now ?? new Date();
        this.nowSerial =
            typeof now === "number"
                ? now
                : serialFromTime(now.getTime() - now.getTimezoneOffset() * 60000);
        this.seed = options.seed ?? 1;
        this.manual = options.calculation === "manual";
        for (const name of options.sheets ?? ["Sheet1"]) this.addSheet(name);
        this.host = this.makeHost();
    }

    // ---------- sheets ----------

    sheets(): string[] {
        return this.sheetList.map((s) => s.name);
    }

    addSheet(name: string): void {
        if (!name.trim() || /[\\/?*[\]:]/.test(name))
            throw new Error(`Invalid sheet name: ${name}`);
        if (this.find(name)) throw new Error(`A sheet named ${name} already exists`);
        const sheet: Sheet = {
            id: this.nextSheetId++,
            name,
            cells: new Map(),
            spillOwner: new Map(),
            hidden: new Set(),
            filtered: new Set(),
            rows: 0,
            cols: 0,
        };
        this.sheetList.push(sheet);
        this.byId.set(sheet.id, sheet);
        if (this.sheetList.length > 1) this.rebuild();
    }

    removeSheet(name: string): void {
        const s = this.sheet(name);
        const order = this.sheets();
        for (const sh of this.sheetList) {
            if (sh === s) continue;
            for (const cell of sh.cells.values()) {
                const f = cell.formula;
                if (f) this.retext(cell, f, removeSheetFromFormula(f.src, s.name, order));
            }
        }
        for (const n of this.names.values()) {
            const text = removeSheetFromFormula(`=${n.refersTo}`, s.name, order).slice(1);
            if (text === n.refersTo) continue;
            n.refersTo = text;
            n.ast = this.parseFormula(`=${text}`).ast;
        }
        this.sheetList.splice(this.sheetList.indexOf(s), 1);
        this.byId.delete(s.id);
        for (const [k, n] of this.names) if (n.scope === s.id) this.names.delete(k);
        for (const [k, t] of this.tableDefs) if (t.sheet === s.id) this.tableDefs.delete(k);
        this.rebuild();
    }

    renameSheet(from: string, to: string): void {
        const s = this.sheet(from);
        if (this.find(to) && this.find(to) !== s)
            throw new Error(`A sheet named ${to} already exists`);
        const old = s.name;
        s.name = to;
        for (const sh of this.sheetList) {
            for (const cell of sh.cells.values()) {
                const f = cell.formula;
                if (!f) continue;
                f.src = renameSheetInFormula(f.src, old, to);
                cell.input = f.src;
                f.ast = this.parseFormula(f.src).ast;
            }
        }
        for (const n of this.names.values()) {
            n.refersTo = renameSheetInFormula(`=${n.refersTo}`, old, to).slice(1);
            n.ast = this.parseFormula(`=${n.refersTo}`).ast;
        }
        this.rebuild();
    }

    // ---------- rows and columns ----------

    /** Inserts `count` rows above row `before` (1-based). */
    insertRows(sheet: string, before: number, count = 1): void {
        this.editStructure(sheet, "rows", before - 1, count, true);
    }

    /** Deletes `count` rows from row `first` (1-based). */
    deleteRows(sheet: string, first: number, count = 1): void {
        this.editStructure(sheet, "rows", first - 1, count, false);
    }

    /** Inserts `count` columns left of column `before` (1 is A). */
    insertColumns(sheet: string, before: number, count = 1): void {
        this.editStructure(sheet, "cols", before - 1, count, true);
    }

    /** Deletes `count` columns from column `first` (1 is A). */
    deleteColumns(sheet: string, first: number, count = 1): void {
        this.editStructure(sheet, "cols", first - 1, count, false);
    }

    /**
     * Cut and paste: moves the cells in `range` so its top-left lands on `to`, on the same sheet.
     * References to the moved cells follow them; references to cells the paste overwrote become
     * #REF!.
     */
    moveRange(sheet: string, range: string, to: string): void {
        const s = this.sheet(sheet);
        const r = parseRange(range);
        const dest = this.address(to);
        if (!r) throw new Error(`Invalid range: ${range}`);
        const move: BlockMove = { sheet: s.name, ...r, dr: dest.row - r.r1, dc: dest.col - r.c1 };
        if (r.r2 + move.dr >= MAX_ROWS || r.c2 + move.dc >= MAX_COLS)
            throw new Error(`The range doesn't fit at ${to}`);
        if (!move.dr && !move.dc) return;

        for (const sh of this.sheetList) {
            for (const cell of sh.cells.values()) {
                const f = cell.formula;
                if (f) this.retext(cell, f, moveFormulaRefs(f.src, move, sh.name));
            }
        }
        for (const n of this.names.values()) {
            const home = this.byId.get(n.sheet)?.name ?? s.name;
            const text = moveFormulaRefs(`=${n.refersTo}`, move, home).slice(1);
            if (text === n.refersTo) continue;
            n.refersTo = text;
            n.ast = this.parseFormula(`=${text}`).ast;
        }

        const lifted: [number, number, Cell][] = [];
        for (const [k, cell] of s.cells) {
            const row = rowOf(k);
            const col = colOf(k);
            if (row >= r.r1 && row <= r.r2 && col >= r.c1 && col <= r.c2) {
                lifted.push([row + move.dr, col + move.dc, cell]);
                s.cells.delete(k);
            }
        }
        for (let row = r.r1 + move.dr; row <= r.r2 + move.dr; row++) {
            for (let col = r.c1 + move.dc; col <= r.c2 + move.dc; col++)
                s.cells.delete(key(s.id, row, col));
        }
        for (const [row, col, cell] of lifted) {
            if (cell.formula) {
                cell.formula.spill = null;
                cell.formula.blocked = null;
                cell.formula.state = STALE;
            }
            s.cells.set(key(s.id, row, col), cell);
            s.rows = Math.max(s.rows, row + 1);
            s.cols = Math.max(s.cols, col + 1);
        }
        s.spillOwner.clear();
        this.circular.clear();
        this.rangeCache.clear();
        this.rebuild();
    }

    // ---------- cells ----------

    setInput(sheet: string, address: string, raw: RawInput): void {
        this.setInputs(sheet, { [address]: raw });
    }

    /** Sets several cells and recalculates once. */
    setInputs(sheet: string, entries: Record<string, RawInput>): void {
        const s = this.sheet(sheet);
        const touched: number[] = [];
        for (const [address, raw] of Object.entries(entries)) {
            const a = this.address(address);
            touched.push(this.write(s, a.row, a.col, raw));
        }
        this.recalc(touched);
    }

    getValue(sheet: string, address: string): Scalar {
        const s = this.sheet(sheet);
        const a = this.address(address);
        return this.readCell(s, a.row, a.col);
    }

    /**
     * Evaluates a formula as if it sat in a cell, without writing it: what a conditional formatting
     * rule's formula gives for that cell. An array result gives its top-left value.
     */
    evaluateAt(sheet: string, address: string, formula: string): Scalar {
        const s = this.sheet(sheet);
        const a = this.address(address);
        if (!this.manual && this.stale) this.calculate();
        const { ast } = this.parseFormula(formula.startsWith("=") ? formula : `=${formula}`);
        if (!ast) return ERR.NAME;
        try {
            const out = this.finish(
                evaluate(ast, new EvalContext(this.host, s.id, a.row, a.col)),
                s.id,
            );
            return out instanceof ArrayValue ? (out.get(0, 0) ?? 0) : out;
        } catch (e) {
            if (e instanceof CellError) return e;
            if (e instanceof RangeError) return ERR.NUM;
            throw e;
        }
    }

    /** Values of a range, row by row. */
    getRange(sheet: string, range: string): Scalar[][] {
        const s = this.sheet(sheet);
        const r = parseRange(range);
        if (!r) throw new Error(`Invalid range: ${range}`);
        const out: Scalar[][] = [];
        for (let row = r.r1; row <= r.r2; row++) {
            const line: Scalar[] = [];
            for (let col = r.c1; col <= r.c2; col++) line.push(this.readCell(s, row, col));
            out.push(line);
        }
        return out;
    }

    getFormula(sheet: string, address: string): string | null {
        const a = this.address(address);
        return (
            this.sheet(sheet).cells.get(key(this.sheet(sheet).id, a.row, a.col))?.formula?.src ??
            null
        );
    }

    getInput(sheet: string, address: string): RawInput {
        const s = this.sheet(sheet);
        const a = this.address(address);
        return s.cells.get(key(s.id, a.row, a.col))?.input ?? null;
    }

    getCell(sheet: string, address: string): CellInfo {
        const s = this.sheet(sheet);
        const a = this.address(address);
        const k = key(s.id, a.row, a.col);
        const cell = s.cells.get(k);
        const value = this.readCell(s, a.row, a.col);
        const owner = cell ? undefined : s.spillOwner.get(k);
        const spill = cell?.formula?.spill ?? null;
        return {
            value,
            input: cell?.input ?? null,
            formula: cell?.formula?.src ?? null,
            parseError: cell?.formula?.parseError ?? null,
            spillAnchor: owner === undefined ? null : formatAddress(rowOf(owner), colOf(owner)),
            spillRange: spill ? formatRange(spill) : null,
            storedAsText: cell?.storedAsText ?? false,
            autoFormat: cell?.autoFormat ?? null,
        };
    }

    /** The used part of a sheet, including spilled results, as a range such as "A1:D20". */
    usedRange(sheet: string): string | null {
        const s = this.sheet(sheet);
        if (!s.rows || !s.cols) return null;
        return formatRange({ r1: 0, c1: 0, r2: s.rows - 1, c2: s.cols - 1 });
    }

    setRowHidden(sheet: string, row: number, hidden: boolean): void {
        const s = this.sheet(sheet);
        if (hidden) s.hidden.add(row - 1);
        else s.hidden.delete(row - 1);
        this.recalcWhere((f) => /\b(SUBTOTAL|AGGREGATE)\s*\(/i.test(f.src));
    }

    /** Hides a row, numbered from 1, as a filter does rather than by hand. */
    setRowFiltered(sheet: string, row: number, filtered: boolean): void {
        const s = this.sheet(sheet);
        if (filtered) s.filtered.add(row - 1);
        else s.filtered.delete(row - 1);
        this.recalcWhere((f) => /\b(SUBTOTAL|AGGREGATE)\s*\(/i.test(f.src));
    }

    // ---------- names and tables ----------

    /** Defines a name such as `TaxRate` for `=Inputs!$B$2`, for the workbook or one sheet. */
    defineName(name: string, refersTo: string, scope?: string): void {
        if (
            !NAME_RE.test(name) ||
            parseAddress(name) ||
            /^[RC]$/i.test(name) ||
            /^(TRUE|FALSE)$/i.test(name)
        ) {
            throw new Error(`Invalid name: ${name}`);
        }
        const scopeSheet = scope === undefined ? null : this.sheet(scope).id;
        const text = refersTo.startsWith("=") ? refersTo.slice(1) : refersTo;
        const first = this.sheetList[0];
        const parsed = this.parseFormula(`=${text}`);
        if (parsed.error) throw new Error(`Invalid reference for ${name}: ${parsed.error}`);
        this.names.set(this.nameKey(name, scopeSheet), {
            name,
            refersTo: text,
            ast: parsed.ast,
            scope: scopeSheet,
            sheet: scopeSheet ?? first?.id ?? 0,
        });
        this.rebuild();
    }

    removeName(name: string, scope?: string): void {
        const scopeSheet = scope === undefined ? null : this.sheet(scope).id;
        this.names.delete(this.nameKey(name, scopeSheet));
        this.rebuild();
    }

    listNames(): NameInfo[] {
        return [...this.names.values()].map((n) => ({
            name: n.name,
            refersTo: `=${n.refersTo}`,
            scope: n.scope === null ? null : (this.byId.get(n.scope)?.name ?? null),
        }));
    }

    /** Adds an Excel table over a range whose first row holds the headers. */
    addTable(name: string, sheet: string, range: string, options: { totals?: boolean } = {}): void {
        if (!NAME_RE.test(name) || parseAddress(name))
            throw new Error(`Invalid table name: ${name}`);
        const r = parseRange(range);
        if (!r || r.r2 <= r.r1) throw new Error(`Invalid table range: ${range}`);
        const s = this.sheet(sheet);
        this.tableDefs.set(name.toUpperCase(), {
            name,
            sheet: s.id,
            ...r,
            totals: options.totals ?? false,
        });
        this.rebuild();
    }

    resizeTable(name: string, range: string): void {
        const t = this.tableDefs.get(name.toUpperCase());
        const r = parseRange(range);
        if (!t || !r) throw new Error(`Unknown table or range: ${name} ${range}`);
        Object.assign(t, r);
        this.rebuild();
    }

    /** Renames a table and the structured references that use it, as Excel does. */
    renameTable(from: string, to: string): void {
        const t = this.tableDefs.get(from.toUpperCase());
        if (!t) throw new Error(`Unknown table: ${from}`);
        if (!NAME_RE.test(to) || parseAddress(to)) throw new Error(`Invalid table name: ${to}`);
        const clash = this.tableDefs.get(to.toUpperCase());
        if (clash && clash !== t) throw new Error(`A table named ${to} already exists`);
        if (this.names.has(this.nameKey(to, null))) throw new Error(`${to} is already a name`);
        const old = t.name;
        this.tableDefs.delete(old.toUpperCase());
        t.name = to;
        this.tableDefs.set(to.toUpperCase(), t);
        for (const sh of this.sheetList) {
            for (const cell of sh.cells.values()) {
                const f = cell.formula;
                if (!f) continue;
                f.src = renameTableInFormula(f.src, old, to);
                cell.input = f.src;
                f.ast = this.parseFormula(f.src).ast;
            }
        }
        for (const n of this.names.values()) {
            n.refersTo = renameTableInFormula(`=${n.refersTo}`, old, to).slice(1);
            n.ast = this.parseFormula(`=${n.refersTo}`).ast;
        }
        this.rebuild();
    }

    removeTable(name: string): void {
        this.tableDefs.delete(name.toUpperCase());
        this.rebuild();
    }

    tables(): { name: string; sheet: string; range: string; totals: boolean }[] {
        return [...this.tableDefs.values()].map((t) => ({
            name: t.name,
            sheet: this.byId.get(t.sheet)?.name ?? "",
            range: formatRange(t),
            totals: t.totals,
        }));
    }

    // ---------- calculation ----------

    onChange(listener: (e: ChangeEvent) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    setCalculation(mode: "auto" | "manual"): void {
        this.manual = mode === "manual";
        if (!this.manual && this.stale) this.calculate();
    }

    /** True in manual calculation when inputs changed since the last calculation. */
    needsCalculation(): boolean {
        return this.stale;
    }

    /** Recalculates every formula (F9), drawing new random numbers. */
    calculate(): void {
        const all: number[] = [];
        for (const s of this.sheetList) {
            for (const [k, c] of s.cells) if (c.formula) all.push(k);
        }
        this.stale = false;
        this.run(all, true);
    }

    setClock(now: Date | number): void {
        this.nowSerial =
            typeof now === "number"
                ? now
                : serialFromTime(now.getTime() - now.getTimezoneOffset() * 60000);
        this.calculate();
    }

    /**
     * The cells and ranges a formula names directly, in the order its text names them, for hints
     * such as "this formula reads B2:B9". A range stays one entry ("B2:B9", or "B:B" for a whole
     * column); a defined name or table contributes the range it covers; `E1#` gives the spilled
     * range. References built while calculating, by INDIRECT or OFFSET, aren't included. A cell
     * without a formula has none.
     */
    precedents(sheet: string, address: string): CellRef[] {
        const s = this.sheet(sheet);
        const a = this.address(address);
        const f = s.cells.get(key(s.id, a.row, a.col))?.formula;
        if (!f) return [];
        const out: CellRef[] = [];
        const seen = new Set<string>();
        for (const read of f.reads) {
            const area = read.spill ? this.spillOf(read.area) : read.area;
            const ref = this.areaRef(area);
            const id = `${ref.sheet}!${ref.address}`;
            if (seen.has(id)) continue;
            seen.add(id);
            out.push(ref);
        }
        return out;
    }

    /**
     * The formulas that name a cell directly, through a reference, a range, a defined name or a
     * table, in sheet order and then row by row. Formulas that only reach it through another
     * formula aren't included; call again on each result to follow the chain.
     */
    dependents(sheet: string, address: string): CellRef[] {
        const s = this.sheet(sheet);
        const a = this.address(address);
        const k = key(s.id, a.row, a.col);
        const found = new Set<number>(this.cellDeps.get(k));
        for (const e of this.rangeIndex.get(s.id * MAX_COLS + a.col) ?? []) {
            if (a.row >= e.area.r1 && a.row <= e.area.r2) found.add(e.formula);
        }
        for (const e of this.wideRanges)
            if (inArea(e.area, s.id, a.row, a.col)) found.add(e.formula);
        const order = new Map(this.sheetList.map((sh, i) => [sh.id, i]));
        return [...found]
            .filter((f) => this.formulaAt(f))
            .sort((x, y) => (order.get(sheetOf(x)) ?? 0) - (order.get(sheetOf(y)) ?? 0) || x - y)
            .map((f) => this.refOf(f));
    }

    circularReferences(): CellRef[] {
        return [...this.circular].map((k) => this.refOf(k));
    }

    /** Every function the engine knows, for autocomplete and for checking content. */
    static functions(): string[] {
        return functionNames();
    }

    // ---------- internals ----------

    private find(name: string): Sheet | undefined {
        const k = name.toLowerCase();
        return this.sheetList.find((s) => s.name.toLowerCase() === k);
    }

    private sheet(name: string): Sheet {
        const s = this.find(name);
        if (!s) throw new Error(`Unknown sheet: ${name}`);
        return s;
    }

    private address(a: string) {
        const p = parseAddress(a);
        if (!p) throw new Error(`Invalid cell address: ${a}`);
        return p;
    }

    private nameKey(name: string, scope: number | null) {
        return `${scope ?? ""}!${name.toUpperCase()}`;
    }

    private areaRef(a: Area): CellRef {
        const sheet = this.byId.get(a.sheet)?.name ?? "";
        const rows = a.r1 === 0 && a.r2 === MAX_ROWS - 1;
        const cols = a.c1 === 0 && a.c2 === MAX_COLS - 1;
        let address: string;
        if (rows && !cols) address = `${colName(a.c1)}:${colName(a.c2)}`;
        else if (cols && !rows) address = `${a.r1 + 1}:${a.r2 + 1}`;
        else if (a.r1 === a.r2 && a.c1 === a.c2) address = formatAddress(a.r1, a.c1);
        else address = formatRange(a);
        return { sheet, address };
    }

    /** The range a spill reference covers now, or just its anchor. */
    private spillOf(a: Area): Area {
        return this.byId.get(a.sheet)?.cells.get(key(a.sheet, a.r1, a.c1))?.formula?.spill ?? a;
    }

    private refOf(k: number): CellRef {
        return {
            sheet: this.byId.get(sheetOf(k))?.name ?? "",
            address: formatAddress(rowOf(k), colOf(k)),
        };
    }

    private parseFormula(src: string): { ast: Ast | null; error: string | null } {
        try {
            return { ast: parse(src.slice(1)), error: null };
        } catch (e) {
            if (e instanceof ParseError) return { ast: null, error: e.message };
            throw e;
        }
    }

    private write(s: Sheet, row: number, col: number, raw: RawInput): number {
        const k = key(s.id, row, col);
        this.rangeCache.clear();
        const old = s.cells.get(k);
        if (old?.formula) this.unregister(k);
        if (raw === null || raw === "") {
            if (old?.formula?.spill) this.releaseSpill(s, old.formula);
            s.cells.delete(k);
            this.blocked.delete(k);
            this.changed.add(k);
            return k;
        }
        s.rows = Math.max(s.rows, row + 1);
        s.cols = Math.max(s.cols, col + 1);
        if (typeof raw === "string" && raw.length > 1 && raw.startsWith("=")) {
            const src = normalizeFormula(raw);
            const parsed = this.parseFormula(src);
            const formula: Formula = {
                src,
                ast: parsed.ast,
                parseError: parsed.error,
                cells: [],
                ranges: [],
                reads: [],
                state: STALE,
                volatile: false,
                result: null,
                spill: old?.formula?.spill ?? null,
                blocked: null,
            };
            s.cells.set(k, {
                input: src,
                value: old?.value ?? null,
                formula,
                autoFormat: null,
                storedAsText: false,
            });
            this.register(k, formula, s.id);
        } else {
            if (old?.formula?.spill) this.releaseSpill(s, old.formula);
            this.blocked.delete(k);
            const p = parseInput(raw);
            s.cells.set(k, {
                input: raw,
                value: p.value,
                formula: null,
                autoFormat: p.autoFormat,
                storedAsText: p.storedAsText,
            });
        }
        this.changed.add(k);
        return k;
    }

    // Dependencies

    private register(k: number, f: Formula, sheet: number): void {
        f.cells = [];
        f.ranges = [];
        f.reads = [];
        if (f.ast) this.collect(f.ast, sheet, f, new Set());
        for (const c of f.cells) {
            let set = this.cellDeps.get(c);
            if (!set) this.cellDeps.set(c, (set = new Set()));
            set.add(k);
        }
        const entries: RangeEntry[] = [];
        for (const area of f.ranges) {
            const e: RangeEntry = { formula: k, area };
            entries.push(e);
            if (area.c2 - area.c1 >= WIDE) this.wideRanges.add(e);
            else {
                for (let c = area.c1; c <= area.c2; c++) {
                    const bk = area.sheet * MAX_COLS + c;
                    let set = this.rangeIndex.get(bk);
                    if (!set) this.rangeIndex.set(bk, (set = new Set()));
                    set.add(e);
                }
            }
        }
        this.rangeEntries.set(k, entries);
    }

    private unregister(k: number): void {
        const cell = this.byId.get(sheetOf(k))?.cells.get(k);
        const f = cell?.formula;
        if (f) for (const c of f.cells) this.cellDeps.get(c)?.delete(k);
        for (const e of this.rangeEntries.get(k) ?? []) {
            this.wideRanges.delete(e);
            for (let c = e.area.c1; c <= e.area.c2 && e.area.c2 - e.area.c1 < WIDE; c++) {
                this.rangeIndex.get(e.area.sheet * MAX_COLS + c)?.delete(e);
            }
        }
        this.rangeEntries.delete(k);
        this.volatiles.delete(k);
        this.blocked.delete(k);
        this.circular.delete(k);
    }

    private sheetsFor(spec: RefSpec, sheet: number): number[] {
        if (spec.sheet === null) return [sheet];
        if (spec.sheetTo !== null) return this.host.sheetSpan(spec.sheet, spec.sheetTo) ?? [];
        const id = this.find(spec.sheet)?.id;
        return id === undefined ? [] : [id];
    }

    private collect(ast: Ast, sheet: number, f: Formula, seen: Set<string>): void {
        switch (ast.t) {
            case "ref":
            case "spill":
                for (const s of this.sheetsFor(ast.ref, sheet)) {
                    const r = ast.ref;
                    const area = { sheet: s, r1: r.r1, c1: r.c1, r2: r.r2, c2: r.c2 };
                    if (r.r1 === r.r2 && r.c1 === r.c2) f.cells.push(key(s, r.r1, r.c1));
                    else f.ranges.push(area);
                    f.reads.push({ area, spill: ast.t === "spill" });
                }
                return;
            case "name": {
                const home = ast.sheet === undefined ? sheet : this.find(ast.sheet)?.id;
                if (home === undefined) return;
                const n = this.lookupName(ast.name, home);
                const id = `${ast.name}@${home}`;
                if (n?.ast && !seen.has(id)) {
                    seen.add(id);
                    this.collect(n.ast, n.sheet, f, seen);
                }
                const t = n || ast.sheet !== undefined ? undefined : this.tableDefs.get(ast.name);
                if (t) this.readTable(f, t.sheet, t);
                return;
            }
            case "struct": {
                const t =
                    ast.table === null
                        ? this.tableAt(sheet, -1, -1, true)
                        : this.tableDefs.get(ast.table.toUpperCase());
                if (t) this.readTable(f, t.sheet, t);
                else if (ast.table === null) {
                    for (const tt of this.tableDefs.values()) {
                        if (tt.sheet === sheet) this.readTable(f, sheet, tt);
                    }
                }
                return;
            }
            case "range":
            case "isect":
                this.collect(ast.l, sheet, f, seen);
                this.collect(ast.r, sheet, f, seen);
                return;
            case "union":
                for (const a of ast.items) this.collect(a, sheet, f, seen);
                return;
            case "un":
            case "pct":
                this.collect(ast.e, sheet, f, seen);
                return;
            case "bin":
                this.collect(ast.l, sheet, f, seen);
                this.collect(ast.r, sheet, f, seen);
                return;
            case "call":
                if (FUNCTIONS[ast.name]?.volatile) f.volatile = true;
                if (!FUNCTIONS[ast.name]) {
                    const n = this.lookupName(ast.name, sheet);
                    const id = `${ast.name}@${sheet}`;
                    if (n?.ast && !seen.has(id)) {
                        seen.add(id);
                        this.collect(n.ast, n.sheet, f, seen);
                    }
                }
                for (const a of ast.args) this.collect(a, sheet, f, seen);
                return;
            case "invoke":
                this.collect(ast.fn, sheet, f, seen);
                for (const a of ast.args) this.collect(a, sheet, f, seen);
                return;
            case "num":
            case "str":
            case "bool":
            case "err":
            case "missing":
            case "array":
                return;
        }
    }

    private readTable(f: Formula, sheet: number, t: TableDef): void {
        const area = { sheet, r1: t.r1, c1: t.c1, r2: t.r2, c2: t.c2 };
        f.ranges.push(area);
        f.reads.push({ area, spill: false });
    }

    private lookupName(name: string, sheet: number): Name | undefined {
        return (
            this.names.get(this.nameKey(name, sheet)) ?? this.names.get(this.nameKey(name, null))
        );
    }

    private tableAt(
        sheet: number,
        row: number,
        col: number,
        onlyOne = false,
    ): TableDef | undefined {
        const ts = [...this.tableDefs.values()].filter((t) => t.sheet === sheet);
        if (onlyOne) return ts.length === 1 ? ts[0] : undefined;
        return ts.find((t) => inArea({ ...t, sheet }, sheet, row, col));
    }

    /** Formulas that read a cell, including spills and blocked spills that cover it. */
    private eachDependent(k: number, out: (f: number) => void): void {
        for (const f of this.cellDeps.get(k) ?? []) out(f);
        const s = sheetOf(k);
        const r = rowOf(k);
        const c = colOf(k);
        for (const e of this.rangeIndex.get(s * MAX_COLS + c) ?? []) {
            if (r >= e.area.r1 && r <= e.area.r2) out(e.formula);
        }
        for (const e of this.wideRanges) if (inArea(e.area, s, r, c)) out(e.formula);
        for (const [anchor, area] of this.blocked)
            if (anchor !== k && inArea(area, s, r, c)) out(anchor);
        const sheet = this.byId.get(s);
        const owner = sheet?.spillOwner.get(k);
        if (owner !== undefined && owner !== k) out(owner);
    }

    // Recalculation

    private recalc(changed: number[]): void {
        if (this.manual) {
            const formulas = changed.filter((k) => this.formulaAt(k));
            this.stale = true;
            for (const k of formulas) {
                const f = this.formulaAt(k);
                if (f) f.state = STALE;
            }
            for (const k of formulas) this.compute(k);
            this.emit();
            return;
        }
        this.run(changed, false);
    }

    private recalcWhere(test: (f: Formula) => boolean): void {
        const ks: number[] = [];
        for (const s of this.sheetList)
            for (const [k, c] of s.cells) if (c.formula && test(c.formula)) ks.push(k);
        this.run(ks, false);
    }

    /** Re-reads every formula's dependencies, after a change to sheets, names or tables. */
    /** Gives a formula new text without re-registering it; callers rebuild afterwards. */
    private retext(cell: Cell, f: Formula, src: string): void {
        if (src === f.src) return;
        const parsed = this.parseFormula(src);
        f.src = src;
        f.ast = parsed.ast;
        f.parseError = parsed.error;
        cell.input = src;
    }

    private editStructure(
        name: string,
        axis: "rows" | "cols",
        at: number,
        count: number,
        insert: boolean,
    ): void {
        const max = axis === "rows" ? MAX_ROWS : MAX_COLS;
        if (!Number.isInteger(at) || !Number.isInteger(count) || at < 0 || count < 1 || at >= max)
            throw new Error(`Invalid ${axis} edit at ${at + 1} for ${count}`);
        const s = this.sheet(name);
        const edit: StructuralEdit = { sheet: s.name, axis, at, count, insert };
        const move = (i: number) => editSpan(i, i, edit)?.[0] ?? null;

        for (const sh of this.sheetList) {
            for (const cell of sh.cells.values()) {
                const f = cell.formula;
                if (f) this.retext(cell, f, editFormulaForStructure(f.src, edit, sh.name));
            }
        }

        const moved = new Map<number, Cell>();
        let rows = 0;
        let cols = 0;
        for (const [k, cell] of s.cells) {
            const r = axis === "rows" ? move(rowOf(k)) : rowOf(k);
            const c = axis === "cols" ? move(colOf(k)) : colOf(k);
            if (r === null || c === null) continue;
            if (cell.formula) {
                cell.formula.spill = null;
                cell.formula.blocked = null;
                cell.formula.state = STALE;
            }
            moved.set(key(s.id, r, c), cell);
            rows = Math.max(rows, r + 1);
            cols = Math.max(cols, c + 1);
        }
        s.cells = moved;
        s.spillOwner.clear();
        s.rows = rows;
        s.cols = cols;
        if (axis === "rows") {
            s.hidden = new Set([...s.hidden].map(move).filter((r) => r !== null));
            s.filtered = new Set([...s.filtered].map(move).filter((r) => r !== null));
        }

        for (const n of this.names.values()) {
            const home = this.byId.get(n.sheet)?.name ?? s.name;
            const text = editFormulaForStructure(`=${n.refersTo}`, edit, home).slice(1);
            if (text === n.refersTo) continue;
            n.refersTo = text;
            n.ast = this.parseFormula(`=${text}`).ast;
        }
        for (const [k, t] of this.tableDefs) {
            if (t.sheet !== s.id) continue;
            const span = axis === "rows" ? editSpan(t.r1, t.r2, edit) : editSpan(t.c1, t.c2, edit);
            if (!span || (axis === "rows" && span[1] <= span[0])) this.tableDefs.delete(k);
            else if (axis === "rows") [t.r1, t.r2] = span;
            else [t.c1, t.c2] = span;
        }
        this.circular.clear();
        this.rangeCache.clear();
        this.rebuild();
    }

    private rebuild(): void {
        this.cellDeps.clear();
        this.rangeIndex.clear();
        this.wideRanges.clear();
        this.rangeEntries.clear();
        this.blocked.clear();
        const all: number[] = [];
        for (const s of this.sheetList) {
            for (const [k, c] of s.cells) {
                if (!c.formula) continue;
                c.formula.volatile = false;
                this.register(k, c.formula, s.id);
                all.push(k);
            }
        }
        this.run(all, false);
    }

    private formulaAt(k: number): Formula | null {
        return this.byId.get(sheetOf(k))?.cells.get(k)?.formula ?? null;
    }

    private run(changed: number[], fresh: boolean): void {
        this.generation++;
        this.rangeCache.clear();
        const dirty = new Set<number>();
        const queue: number[] = [...changed, ...this.volatiles];
        const mark = (f: number) => {
            if (dirty.has(f)) return;
            dirty.add(f);
            queue.push(f);
        };
        for (const k of queue) if (this.formulaAt(k)) dirty.add(k);
        const seen = new Set<number>();
        while (queue.length) {
            const k = queue.pop();
            if (k === undefined) break;
            if (seen.has(k)) continue;
            seen.add(k);
            this.eachDependent(k, mark);
            const f = this.formulaAt(k);
            if (f?.spill) this.eachCell(f.spill, (c) => queue.push(c));
        }
        for (const k of dirty) {
            const f = this.formulaAt(k);
            if (f) {
                f.state = STALE;
                this.circular.delete(k);
            }
        }
        if (fresh) this.circular.clear();
        for (const k of this.order(dirty)) this.compute(k);
        let rounds = 0;
        while (this.pending.size && rounds++ < 100) {
            const more = [...this.pending];
            this.pending.clear();
            const again = new Set<number>();
            const q2 = [...more];
            const mark2 = (f: number) => {
                if (again.has(f)) return;
                again.add(f);
                q2.push(f);
            };
            while (q2.length) {
                const k = q2.pop();
                if (k === undefined) break;
                this.eachDependent(k, mark2);
            }
            for (const k of again) {
                const f = this.formulaAt(k);
                if (f) f.state = STALE;
            }
            for (const k of again) this.compute(k);
        }
        this.emit();
    }

    /** Orders stale formulas so precedents come first, without recursion. */
    private order(dirty: Set<number>): number[] {
        const out: number[] = [];
        const done = new Set<number>();
        const active = new Set<number>();
        for (const start of dirty) {
            if (done.has(start)) continue;
            const stack: { k: number; deps: number[] | null; i: number }[] = [
                { k: start, deps: null, i: 0 },
            ];
            active.add(start);
            while (stack.length) {
                const top = stack[stack.length - 1];
                if (!top) break;
                top.deps ??= this.dirtyPrecedents(top.k, dirty);
                if (top.i < top.deps.length) {
                    const d = top.deps[top.i++];
                    if (d !== undefined && !done.has(d) && !active.has(d)) {
                        active.add(d);
                        stack.push({ k: d, deps: null, i: 0 });
                    }
                    continue;
                }
                stack.pop();
                active.delete(top.k);
                done.add(top.k);
                out.push(top.k);
            }
        }
        return out;
    }

    private dirtyPrecedents(k: number, dirty: Set<number>): number[] {
        const f = this.formulaAt(k);
        if (!f) return [];
        const out: number[] = [];
        const consider = (c: number) => {
            if (dirty.has(c)) out.push(c);
            else {
                const owner = this.byId.get(sheetOf(c))?.spillOwner.get(c);
                if (owner !== undefined && dirty.has(owner)) out.push(owner);
            }
        };
        for (const c of f.cells) consider(c);
        for (const a of f.ranges) {
            const sheet = this.byId.get(a.sheet);
            if (!sheet) continue;
            const r2 = Math.min(a.r2, sheet.rows - 1);
            const c2 = Math.min(a.c2, sheet.cols - 1);
            const size = (r2 - a.r1 + 1) * (c2 - a.c1 + 1);
            if (size <= 0) continue;
            if (size <= dirty.size * 4) {
                for (let r = a.r1; r <= r2; r++)
                    for (let c = a.c1; c <= c2; c++) consider(key(a.sheet, r, c));
            } else {
                for (const d of dirty) {
                    if (inArea(a, sheetOf(d), rowOf(d), colOf(d))) out.push(d);
                    else {
                        const sp = this.formulaAt(d)?.spill;
                        if (
                            sp?.sheet === a.sheet &&
                            sp.r1 <= a.r2 &&
                            sp.r2 >= a.r1 &&
                            sp.c1 <= a.c2 &&
                            sp.c2 >= a.c1
                        )
                            out.push(d);
                    }
                }
            }
        }
        return out;
    }

    private eachCell(a: Area, fn: (k: number) => void): void {
        for (let r = a.r1; r <= a.r2; r++)
            for (let c = a.c1; c <= a.c2; c++) fn(key(a.sheet, r, c));
    }

    private compute(k: number): void {
        const s = this.byId.get(sheetOf(k));
        const cell = s?.cells.get(k);
        const f = cell?.formula;
        if (!s || !cell || f?.state !== STALE) return;
        f.state = COMPUTING;
        this.stack.push(k);
        const savedFlag = this.volatileFlag;
        const savedCalls = this.randomCalls;
        this.volatileFlag = f.volatile;
        this.randomCalls = 0;
        const row = rowOf(k);
        const col = colOf(k);
        let out: Value;
        if (!f.ast) out = ERR.NAME;
        else {
            try {
                out = evaluate(f.ast, new EvalContext(this.host, s.id, row, col));
            } catch (e) {
                if (e instanceof RangeError) out = ERR.NUM;
                else throw e;
            }
        }
        let value: Scalar = null;
        let result: ArrayValue | null = null;
        try {
            const r = this.finish(out, s.id);
            if (r instanceof ArrayValue) result = r;
            else value = r;
        } catch (e) {
            if (!(e instanceof CellError)) throw e;
            value = e;
        }
        if (this.volatileFlag) this.volatiles.add(k);
        else this.volatiles.delete(k);
        this.volatileFlag = savedFlag;
        this.randomCalls = savedCalls;
        this.stack.pop();
        if (this.circular.has(k)) {
            result = null;
            value = 0;
        }
        const oldSpill = f.spill;
        f.result = null;
        f.blocked = null;
        this.blocked.delete(k);
        let spill: Area | null = null;
        if (result) {
            const area: Area = {
                sheet: s.id,
                r1: row,
                c1: col,
                r2: row + result.height - 1,
                c2: col + result.width - 1,
            };
            if (area.r2 >= MAX_ROWS || area.c2 >= MAX_COLS || this.isBlocked(s, area, k)) {
                f.blocked = area;
                this.blocked.set(k, area);
                value = ERR.SPILL;
            } else {
                spill = area;
                f.result = result;
                value = result.get(0, 0);
            }
        }
        value ??= null;
        if (!sameArea(oldSpill, spill)) {
            if (oldSpill) {
                this.eachCell(oldSpill, (c) => {
                    if (s.spillOwner.get(c) === k) s.spillOwner.delete(c);
                    if (c !== k) {
                        this.pending.add(c);
                        this.changed.add(c);
                    }
                });
            }
            if (spill) {
                this.eachCell(spill, (c) => {
                    if (c !== k) {
                        s.spillOwner.set(c, k);
                        this.pending.add(c);
                    }
                });
                s.rows = Math.max(s.rows, spill.r2 + 1);
                s.cols = Math.max(s.cols, spill.c2 + 1);
            }
        }
        f.spill = spill;
        this.invalidate({ sheet: s.id, r1: row, c1: col, r2: row, c2: col });
        if (oldSpill) this.invalidate(oldSpill);
        if (spill) {
            this.invalidate(spill);
            this.eachCell(spill, (c) => this.changed.add(c));
        }
        if (!sameScalar(cell.value, value)) this.changed.add(k);
        cell.value = value;
        f.state = FRESH;
    }

    private invalidate(a: Area): void {
        if (!this.rangeCache.size) return;
        for (const [id, e] of this.rangeCache) {
            const b = e.area;
            if (
                b.sheet === a.sheet &&
                b.r1 <= a.r2 &&
                b.r2 >= a.r1 &&
                b.c1 <= a.c2 &&
                b.c2 >= a.c1
            ) {
                this.rangeCache.delete(id);
            }
        }
    }

    private isBlocked(s: Sheet, area: Area, anchor: number): boolean {
        for (let r = area.r1; r <= area.r2; r++) {
            for (let c = area.c1; c <= area.c2; c++) {
                const k = key(s.id, r, c);
                if (k === anchor) continue;
                if (s.cells.has(k)) return true;
                const owner = s.spillOwner.get(k);
                if (owner !== undefined && owner !== anchor) return true;
            }
        }
        return false;
    }

    private releaseSpill(s: Sheet, f: Formula): void {
        const area = f.spill;
        if (!area) return;
        this.eachCell(area, (c) => {
            if (s.spillOwner.get(c) !== undefined && s.cells.get(c)?.formula !== f)
                s.spillOwner.delete(c);
            this.changed.add(c);
        });
        f.spill = null;
        f.result = null;
    }

    /** A formula's final result: a single value, or an array to spill. Blanks show as 0. */
    private finish(v: Value, sheet: number): Scalar | ArrayValue {
        if (v instanceof LambdaValue) return ERR.CALC;
        if (v instanceof RefValue) {
            const a = v.single;
            if (!a) return ERR.VALUE;
            if (a.r1 === a.r2 && a.c1 === a.c2) return this.host.cell(a.sheet, a.r1, a.c1) ?? 0;
            const ctx = new EvalContext(this.host, sheet, 0, 0);
            return this.finish(materialize(areaGrid(a, ctx)), sheet);
        }
        if (v instanceof ArrayValue) {
            if (v.height === 1 && v.width === 1) return v.get(0, 0) ?? 0;
            return new ArrayValue(v.rows.map((row) => row.map((x) => x ?? 0)));
        }
        return v ?? 0;
    }

    private readCell(s: Sheet, row: number, col: number): Scalar {
        if (row < 0 || col < 0 || row >= MAX_ROWS || col >= MAX_COLS) return ERR.REF;
        const k = key(s.id, row, col);
        const cell = s.cells.get(k);
        if (cell) {
            const f = cell.formula;
            if (f) {
                if (f.state === STALE && !this.manual) this.compute(k);
                else if (f.state === COMPUTING) return this.cycle(k);
            }
            return cell.value;
        }
        const owner = s.spillOwner.get(k);
        if (owner === undefined) return null;
        const f = this.formulaAt(owner);
        if (!f) return null;
        if (f.state === STALE && !this.manual) this.compute(owner);
        else if (f.state === COMPUTING) return this.cycle(owner);
        const anchor = s.spillOwner.get(k);
        if (anchor !== owner || !f.result) return null;
        return f.result.get(row - rowOf(owner), col - colOf(owner));
    }

    private cycle(k: number): Scalar {
        const at = this.stack.lastIndexOf(k);
        for (let i = Math.max(0, at); i < this.stack.length; i++) {
            const c = this.stack[i];
            if (c !== undefined) this.circular.add(c);
        }
        return 0;
    }

    private emit(): void {
        if (!this.changed.size) return;
        const cells = [...this.changed].map((k) => this.refOf(k));
        this.changed.clear();
        for (const l of this.listeners) l({ cells });
    }

    private makeHost(): EvalHost {
        return {
            sheetId: (name) => this.find(name)?.id,
            sheetSpan: (from, to) => {
                const a = this.sheetList.findIndex(
                    (s) => s.name.toLowerCase() === from.toLowerCase(),
                );
                const b = this.sheetList.findIndex(
                    (s) => s.name.toLowerCase() === to.toLowerCase(),
                );
                if (a < 0 || b < 0) return undefined;
                return this.sheetList.slice(Math.min(a, b), Math.max(a, b) + 1).map((s) => s.id);
            },
            cell: (sheet, row, col) => {
                const s = this.byId.get(sheet);
                return s ? this.readCell(s, row, col) : ERR.REF;
            },
            range: (a) => {
                const id = `${a.sheet}:${a.r1}:${a.c1}:${a.r2}:${a.c2}`;
                const hit = this.rangeCache.get(id);
                if (hit) return hit.values;
                const s = this.byId.get(a.sheet);
                const rows: Scalar[][] = [];
                for (let r = a.r1; r <= a.r2; r++) {
                    const line: Scalar[] = [];
                    for (let c = a.c1; c <= a.c2; c++)
                        line.push(s ? this.readCell(s, r, c) : ERR.REF);
                    rows.push(line);
                }
                const values = new ArrayValue(rows);
                if (this.rangeCache.size >= 256) this.rangeCache.clear();
                this.rangeCache.set(id, { area: a, values });
                return values;
            },
            spillArea: (sheet, row, col) => {
                const s = this.byId.get(sheet);
                if (!s) return ERR.REF;
                const k = key(sheet, row, col);
                const f = s.cells.get(k)?.formula;
                if (!f) return ERR.REF;
                if (f.state === STALE && !this.manual) this.compute(k);
                else if (f.state === COMPUTING) {
                    this.cycle(k);
                    return ERR.REF;
                }
                if (f.spill) return f.spill;
                if (f.blocked) return ERR.SPILL;
                return { sheet, r1: row, c1: col, r2: row, c2: col };
            },
            extent: (sheet) => {
                const s = this.byId.get(sheet);
                return { rows: s?.rows ?? 0, cols: s?.cols ?? 0 };
            },
            name: (name, sheet) => {
                const n = this.lookupName(name, sheet);
                return n?.ast ? { ast: n.ast, sheet: n.sheet } : undefined;
            },
            structured: (table, spec, sheet, row, col) => {
                const t =
                    table === null
                        ? this.tableAt(sheet, row, col)
                        : this.tableDefs.get(table.toUpperCase());
                const ts = t ? this.byId.get(t.sheet) : undefined;
                if (!t || !ts) return ERR.REF;
                return resolveStructured(t, spec, sheet, row, (r, c) => this.readCell(ts, r, c));
            },
            formula: (sheet, row, col) =>
                this.byId.get(sheet)?.cells.get(key(sheet, row, col))?.formula?.src ?? null,
            rowHidden: (sheet, row) => this.byId.get(sheet)?.hidden.has(row) ?? false,
            rowFiltered: (sheet, row) => this.byId.get(sheet)?.filtered.has(row) ?? false,
            sheetNames: () => this.sheets(),
            now: () => this.nowSerial,
            random: () => {
                const k = this.stack[this.stack.length - 1] ?? 0;
                return mulberry(hash(this.seed, this.generation, k, this.randomCalls++));
            },
            markVolatile: () => {
                this.volatileFlag = true;
            },
        };
    }
}
