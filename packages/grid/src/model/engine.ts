// The workbook port over our formula engine. Number formats are kept here, since the engine only
// knows the format a typed value implies (a $ or a %), which shows when no format is set.
import { CellError as EngineError, quoteSheet, tokenize, Workbook } from "@cellwise/engine";
import type { AutoFormat, RawInput, Scalar } from "@cellwise/engine";
import { addressesIn, parseRange, rangeLabel } from "./address";
import { formatValue } from "./format";
import type { MemoryWorkbookInit } from "./memory";
import type {
    CalculationMode,
    CellFormat,
    CellRef,
    CellValue,
    NamedRange,
    NumberFormat,
    WorkbookChange,
    WorkbookPort,
} from "./port";
import { asErrorCode, cellError } from "./port";

export interface EngineWorkbookInit extends MemoryWorkbookInit {
    /** The date and time TODAY and NOW read; the real clock when absent. */
    readonly now?: Date | number;
    /** Seeds RAND and RANDBETWEEN so their values repeat. */
    readonly seed?: number;
    readonly calculation?: CalculationMode;
}

const AUTO: Record<NonNullable<AutoFormat>, NumberFormat> = {
    percent: "percent",
    currency: "currency",
    date: "date",
    time: "time",
};

function toValue(value: Scalar): CellValue {
    if (value instanceof EngineError) return cellError(asErrorCode(value.code) ?? "#VALUE!");
    return value;
}

function inputText(raw: RawInput): string {
    if (raw === null) return "";
    if (typeof raw === "boolean") return raw ? "TRUE" : "FALSE";
    return String(raw);
}

export class EngineWorkbook implements WorkbookPort {
    private readonly wb: Workbook;
    private readonly formats = new Map<string, Map<string, CellFormat>>();
    private readonly listeners = new Set<(change: WorkbookChange) => void>();
    private pending: Map<string, Record<string, RawInput>> | null = null;
    private quiet = 0;
    private manualMode: boolean;

    constructor(init: MemoryWorkbookInit | EngineWorkbookInit) {
        const extra: EngineWorkbookInit = init;
        const sheets = init.sheets.map((s) => s.name);
        this.manualMode = extra.calculation === "manual";
        this.wb = new Workbook({
            sheets: sheets.length ? sheets : ["Sheet1"],
            ...(extra.now === undefined ? {} : { now: extra.now }),
            ...(extra.seed === undefined ? {} : { seed: extra.seed }),
            ...(extra.calculation ? { calculation: extra.calculation } : {}),
        });
        this.wb.onChange((e) => {
            if (this.quiet) return;
            const cells = e.cells.map((c) => ({ sheet: c.sheet, addr: c.address }));
            this.emit({ kind: "cells", cells });
        });
        this.silently(() => {
            for (const sheet of init.sheets) {
                const formats = new Map<string, CellFormat>();
                for (const [addr, f] of Object.entries(sheet.formats ?? {}))
                    formats.set(addr.toUpperCase(), f);
                this.formats.set(sheet.name, formats);
                const entries: Record<string, RawInput> = {};
                for (const [addr, input] of Object.entries(sheet.cells ?? {}))
                    if (input !== "") entries[addr.toUpperCase()] = String(input);
                if (Object.keys(entries).length) this.wb.setInputs(sheet.name, entries);
            }
            const first = sheets[0] ?? "Sheet1";
            for (const [name, target] of Object.entries(init.names ?? {})) {
                const bang = target.lastIndexOf("!");
                const sheet = bang < 0 ? first : target.slice(0, bang).replace(/^'|'$/g, "");
                const range = parseRange(bang < 0 ? target : target.slice(bang + 1));
                if (!range) continue;
                const abs = rangeLabel(range).replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");
                this.wb.defineName(name, `=${quoteSheet(sheet)}!${abs}`);
            }
        });
    }

    /** The engine underneath, for checks that read more than the port offers. */
    get engine(): Workbook {
        return this.wb;
    }

    private silently(run: () => void): void {
        this.quiet++;
        try {
            run();
        } finally {
            this.quiet--;
        }
    }

    private emit(change: WorkbookChange): void {
        for (const listener of this.listeners) listener(change);
    }

    sheets(): readonly string[] {
        return this.wb.sheets();
    }

    getInput(sheet: string, addr: string): string {
        const queued = this.pending?.get(sheet)?.[addr];
        if (queued !== undefined) return inputText(queued);
        return inputText(this.wb.getInput(sheet, addr));
    }

    setInput(sheet: string, addr: string, input: string): void {
        const raw = input === "" ? null : input;
        if (this.pending) {
            const entries = this.pending.get(sheet) ?? {};
            entries[addr] = raw;
            this.pending.set(sheet, entries);
            return;
        }
        this.wb.setInput(sheet, addr, raw);
    }

    getValue(sheet: string, addr: string): CellValue {
        return toValue(this.wb.getValue(sheet, addr));
    }

    getFormula(sheet: string, addr: string): string | null {
        return this.wb.getFormula(sheet, addr);
    }

    getFormat(sheet: string, addr: string): CellFormat {
        const set = this.formats.get(sheet)?.get(addr);
        if (set?.number || set?.code) return set;
        const auto = this.wb.getCell(sheet, addr).autoFormat;
        return auto ? { ...set, number: AUTO[auto] } : (set ?? {});
    }

    setFormat(sheet: string, addr: string, format: CellFormat): void {
        let formats = this.formats.get(sheet);
        if (!formats) this.formats.set(sheet, (formats = new Map<string, CellFormat>()));
        if (Object.keys(format).length === 0) formats.delete(addr);
        else formats.set(addr, format);
        this.emit({ kind: "cells", cells: [{ sheet, addr }] });
    }

    display(sheet: string, addr: string): string {
        return formatValue(this.getValue(sheet, addr), this.getFormat(sheet, addr));
    }

    usedCells(sheet: string): readonly string[] {
        const used = this.wb.usedRange(sheet);
        const range = used ? parseRange(used) : null;
        if (!range) return [];
        return addressesIn(range).filter((addr) => this.wb.getInput(sheet, addr) !== null);
    }

    onChange(listener: (change: WorkbookChange) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    batch(write: () => void): void {
        if (this.pending) {
            write();
            return;
        }
        const pending = new Map<string, Record<string, RawInput>>();
        this.pending = pending;
        try {
            write();
        } finally {
            this.pending = null;
        }
        for (const [sheet, entries] of pending) this.wb.setInputs(sheet, entries);
    }

    resolveName(name: string): NamedRange | null {
        const found = this.wb
            .listNames()
            .find((n) => n.name.toUpperCase() === name.toUpperCase() && n.scope === null);
        const m = found && /^=(?:'((?:[^']|'')+)'|([^!]+))!(.+)$/.exec(found.refersTo);
        const range = m?.[3] ? parseRange(m[3].replace(/\$/g, "")) : null;
        if (!m || !range) return null;
        return { sheet: m[1]?.replace(/''/g, "'") ?? m[2] ?? "", range: rangeLabel(range) };
    }

    defineName(name: string, sheet: string, range: string): boolean {
        const parsed = parseRange(range.replace(/\$/g, ""));
        if (!parsed) return false;
        const abs = rangeLabel(parsed).replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");
        try {
            this.wb.defineName(name, `=${quoteSheet(sheet)}!${abs}`);
        } catch {
            return false;
        }
        this.emit({ kind: "all" });
        return true;
    }

    linkAt(sheet: string, addr: string): string | null {
        const formula = this.wb.getFormula(sheet, addr);
        if (!formula || !/^=\s*HYPERLINK\s*\(/i.test(formula)) return null;
        const body = formula.slice(1);
        let tokens;
        try {
            tokens = tokenize(body);
        } catch {
            return null;
        }
        const open = tokens.find((t) => t.type === "paren" && t.text === "(");
        if (!open) return null;
        let depth = 0;
        let end = body.length;
        for (const t of tokens) {
            if (t.start <= open.start) continue;
            const opens = (t.type === "paren" || t.type === "brace") && /[({]/.test(t.text);
            const closes = (t.type === "paren" || t.type === "brace") && /[)}]/.test(t.text);
            if (opens) depth++;
            else if (closes && depth > 0) depth--;
            else if (depth === 0 && (closes || t.type === "comma")) {
                end = t.start;
                break;
            }
        }
        const link = this.wb.evaluateAt(sheet, addr, `=${body.slice(open.end, end)}`);
        return typeof link === "string" ? link : null;
    }

    spillSource(sheet: string, addr: string): string | null {
        const cell = this.wb.getCell(sheet, addr);
        if (cell.spillAnchor) return cell.spillAnchor;
        return cell.spillRange ? addr : null;
    }

    circularCells(): readonly CellRef[] {
        return this.wb.circularReferences().map((c) => ({ sheet: c.sheet, addr: c.address }));
    }

    moveRange(sheet: string, from: string, toSheet: string, to: string): void {
        if (toSheet === sheet) {
            this.wb.moveRange(sheet, from, to);
        } else {
            // Across sheets the inputs move as typed; references to them stay where they were.
            const range = parseRange(from);
            const dest = parseRange(to);
            if (!range || !dest) return;
            const target: Record<string, RawInput> = {};
            const source: Record<string, RawInput> = {};
            for (const addr of addressesIn(range)) {
                const at = parseRange(addr);
                if (!at) continue;
                const moved = addressesIn({
                    top: dest.top + at.top - range.top,
                    left: dest.left + at.left - range.left,
                    bottom: dest.top + at.top - range.top,
                    right: dest.left + at.left - range.left,
                })[0];
                if (moved) target[moved] = this.wb.getInput(sheet, addr);
                source[addr] = null;
            }
            this.wb.setInputs(sheet, source);
            this.wb.setInputs(toSheet, target);
        }
        this.emit({ kind: "all" });
    }

    readonly calculation = {
        mode: (): CalculationMode => (this.manualMode ? "manual" : "auto"),
        setMode: (mode: CalculationMode) => {
            this.manualMode = mode === "manual";
            this.wb.setCalculation(mode);
            this.emit({ kind: "all" });
        },
        stale: (): boolean => this.wb.needsCalculation(),
        recalculate: () => {
            this.wb.calculate();
            this.emit({ kind: "all" });
        },
    };
}
