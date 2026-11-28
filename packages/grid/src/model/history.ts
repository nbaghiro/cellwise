// Undo and redo as lists of cell edits, applied back through the workbook port.
import type { CellFormat, WorkbookPort } from "./port";

export interface CellState {
    readonly input: string;
    readonly format: CellFormat;
}

export interface CellEdit {
    readonly sheet: string;
    readonly addr: string;
    readonly before: CellState;
    readonly after: CellState;
}

export const UNDO_LIMIT = 50;

export function readState(port: WorkbookPort, sheet: string, addr: string): CellState {
    return { input: port.getInput(sheet, addr), format: port.getFormat(sheet, addr) };
}

const sameFormat = (a: CellFormat, b: CellFormat) =>
    a.number === b.number && Boolean(a.bold) === Boolean(b.bold);

export const unchanged = (edit: CellEdit): boolean =>
    edit.before.input === edit.after.input && sameFormat(edit.before.format, edit.after.format);

/** Writes each edit's before or after state. */
export function applyEdits(
    port: WorkbookPort,
    edits: readonly CellEdit[],
    side: "before" | "after",
): void {
    const write = () => {
        for (const edit of edits) {
            const state = edit[side];
            const now = readState(port, edit.sheet, edit.addr);
            if (!sameFormat(now.format, state.format))
                port.setFormat(edit.sheet, edit.addr, state.format);
            if (now.input !== state.input) port.setInput(edit.sheet, edit.addr, state.input);
        }
    };
    if (port.batch) port.batch(write);
    else write();
}

export class History {
    private done: (readonly CellEdit[])[] = [];
    private undone: (readonly CellEdit[])[] = [];
    private readonly limit: number;

    constructor(limit = UNDO_LIMIT) {
        this.limit = limit;
    }

    /** Records one step; a new step clears the redo list. */
    record(edits: readonly CellEdit[]): void {
        const real = edits.filter((e) => !unchanged(e));
        if (real.length === 0) return;
        this.done.push(real);
        if (this.done.length > this.limit) this.done.shift();
        this.undone = [];
    }

    undo(): readonly CellEdit[] | null {
        const step = this.done.pop();
        if (!step) return null;
        this.undone.push(step);
        return step;
    }

    redo(): readonly CellEdit[] | null {
        const step = this.undone.pop();
        if (!step) return null;
        this.done.push(step);
        return step;
    }

    get canUndo(): boolean {
        return this.done.length > 0;
    }

    get canRedo(): boolean {
        return this.undone.length > 0;
    }
}
