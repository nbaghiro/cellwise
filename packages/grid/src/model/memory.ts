// A workbook port with no formula engine, for tests and for sheets of constants. A formula is
// stored as typed and has no value.
import { parseRange, rangeLabel } from "./address";
import { formatValue, parseConstant } from "./format";
import type {
    CellFormat,
    CellRef,
    CellValue,
    NamedRange,
    WorkbookChange,
    WorkbookPort,
} from "./port";

export interface MemorySheet {
    readonly name: string;
    /** Inputs by A1 address, as typed. */
    readonly cells?: Readonly<Record<string, string | number>>;
    readonly formats?: Readonly<Record<string, CellFormat>>;
}

export interface MemoryWorkbookInit {
    readonly sheets: readonly MemorySheet[];
    /** Defined names, such as { Units: "Sheet1!C2:C10" } or { Units: "C2:C10" } for the first sheet. */
    readonly names?: Readonly<Record<string, string>>;
}

interface SheetData {
    inputs: Map<string, string>;
    formats: Map<string, CellFormat>;
}

export class MemoryWorkbook implements WorkbookPort {
    private readonly data = new Map<string, SheetData>();
    private readonly names = new Map<string, NamedRange>();
    private readonly listeners = new Set<(change: WorkbookChange) => void>();
    private pending: CellRef[] | null = null;

    constructor(init: MemoryWorkbookInit) {
        for (const sheet of init.sheets) {
            const inputs = new Map<string, string>();
            for (const [addr, input] of Object.entries(sheet.cells ?? {}))
                if (input !== "") inputs.set(addr.toUpperCase(), String(input));
            const formats = new Map(
                Object.entries(sheet.formats ?? {}).map(([a, f]) => [a.toUpperCase(), f]),
            );
            this.data.set(sheet.name, { inputs, formats });
        }
        const first = init.sheets[0]?.name ?? "Sheet1";
        for (const [name, target] of Object.entries(init.names ?? {})) {
            const bang = target.lastIndexOf("!");
            const sheet = bang < 0 ? first : target.slice(0, bang).replace(/^'|'$/g, "");
            const range = parseRange(bang < 0 ? target : target.slice(bang + 1));
            if (range) this.names.set(name.toUpperCase(), { sheet, range: rangeLabel(range) });
        }
    }

    private sheet(name: string): SheetData {
        const found = this.data.get(name);
        if (!found) throw new Error(`No sheet called ${name}`);
        return found;
    }

    private emit(cells: CellRef[]): void {
        if (this.pending) {
            this.pending.push(...cells);
            return;
        }
        for (const listener of this.listeners) listener({ kind: "cells", cells });
    }

    sheets(): readonly string[] {
        return [...this.data.keys()];
    }

    getInput(sheet: string, addr: string): string {
        return this.sheet(sheet).inputs.get(addr) ?? "";
    }

    setInput(sheet: string, addr: string, input: string): void {
        const { inputs } = this.sheet(sheet);
        if (input === "") inputs.delete(addr);
        else inputs.set(addr, input);
        this.emit([{ sheet, addr }]);
    }

    getValue(sheet: string, addr: string): CellValue {
        const input = this.getInput(sheet, addr);
        return input.startsWith("=") ? null : parseConstant(input);
    }

    getFormula(sheet: string, addr: string): string | null {
        const input = this.getInput(sheet, addr);
        return input.startsWith("=") ? input : null;
    }

    getFormat(sheet: string, addr: string): CellFormat {
        return this.sheet(sheet).formats.get(addr) ?? {};
    }

    setFormat(sheet: string, addr: string, format: CellFormat): void {
        const { formats } = this.sheet(sheet);
        if (Object.keys(format).length === 0) formats.delete(addr);
        else formats.set(addr, format);
        this.emit([{ sheet, addr }]);
    }

    display(sheet: string, addr: string): string {
        return formatValue(this.getValue(sheet, addr), this.getFormat(sheet, addr));
    }

    usedCells(sheet: string): readonly string[] {
        return [...this.sheet(sheet).inputs.keys()];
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
        const cells: CellRef[] = [];
        this.pending = cells;
        try {
            write();
        } finally {
            this.pending = null;
        }
        if (cells.length) this.emit(cells);
    }

    resolveName(name: string): NamedRange | null {
        return this.names.get(name.toUpperCase()) ?? null;
    }
}
