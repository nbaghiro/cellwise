// Plays solution actions without a browser, for check:content and the server re-check. Sheet
// actions (enter, select and the fill and format shortcuts) are handled here; anything else goes to
// the step's format, and an action nobody handles is reported.
import { shiftFormula } from "@cellwise/engine";
import {
    addressesIn,
    currentRegion,
    edge,
    lastUsed,
    parseRange,
    rangeLabel,
} from "@cellwise/grid/model";
import type { CellAddress, CellFormat, CellRange } from "@cellwise/grid/model";
import type { ShortcutId } from "./keys";
import type { StepSession } from "./session";
import type { ExerciseSheet } from "./sheet";
import { splitRef } from "./sheet";
import type { SolutionAction } from "./types";

/** The grid's Name Box, as GRID.nameBox names it. */
const NAME_BOX = "grid-name-box";

/** "Sheet1!A1" for every cell the spec's `locked` list covers, addressed as the grid reads it. */
function lockedCells(sheet: ExerciseSheet): Set<string> {
    const out = new Set<string>();
    for (const entry of sheet.spec.locked ?? []) {
        const { sheet: on, range } = splitRef(entry);
        const parsed = parseRange(range.replace(/\$/g, ""));
        if (parsed)
            for (const addr of addressesIn(parsed)) out.add(`${on ?? sheet.firstSheet}!${addr}`);
    }
    return out;
}

/**
 * A selection and the sheet it's on, moved by select actions as in the grid. Like the grid, it
 * leaves locked cells alone, and an action that tries to write one counts as unplayable.
 */
export class SheetDriver {
    private sheetName: string;
    private range: CellRange;
    private readonly locked: Set<string>;
    /** Set when the current action tried to write a locked cell. */
    private blocked = false;
    /** What has been typed into the Name Box since it was clicked, or null when it isn't. */
    private nameBox: string | null = null;
    /** What has been typed into the active cell and not yet entered, or null. */
    private editing: string | null = null;
    readonly sheet: ExerciseSheet;

    constructor(sheet: ExerciseSheet, start = "A1") {
        this.sheet = sheet;
        this.sheetName = sheet.firstSheet;
        this.range = parseRange(start) ?? { top: 0, left: 0, bottom: 0, right: 0 };
        this.locked = lockedCells(sheet);
    }

    /** False, and the action is marked blocked, when the cell is locked. */
    private writable(sheet: string, addr: string): boolean {
        if (!this.locked.has(`${sheet}!${addr}`)) return true;
        this.blocked = true;
        return false;
    }

    private write(sheet: string, addr: string, text: string): void {
        if (this.writable(sheet, addr)) this.sheet.setInput(sheet, addr, text);
    }

    get activeSheet(): string {
        return this.sheetName;
    }

    private get isCell(): boolean {
        return this.range.top === this.range.bottom && this.range.left === this.range.right;
    }

    get selection(): string {
        return rangeLabel(this.range);
    }

    select(ref: string): void {
        const { sheet, range } = splitRef(ref);
        const parsed = parseRange(range.replace(/\$/g, ""));
        if (!parsed) throw new Error(`Not a cell or range: ${ref}`);
        if (sheet) this.sheetName = sheet;
        this.range = parsed;
    }

    enter(ref: string, text: string): void {
        this.select(ref);
        const { sheetName, range } = this;
        const addr = rangeLabel({ ...range, bottom: range.top, right: range.left });
        if (!this.writable(sheetName, addr)) return;
        this.sheet.setInput(sheetName, addr, text);
        // Tables grow and calculated columns fill, as they do when the learner types.
        for (const effect of this.sheet.afterEntry(sheetName, addr))
            this.write(sheetName, effect.addr, effect.input);
    }

    private fill(down: boolean): void {
        const { sheetName, range } = this;
        this.sheet.batch(() => {
            for (let r = range.top; r <= range.bottom; r++) {
                for (let c = range.left; c <= range.right; c++) {
                    const srcR = down ? range.top : r;
                    const srcC = down ? c : range.left;
                    if (r === srcR && c === srcC) continue;
                    const src = rangeLabel({ top: srcR, left: srcC, bottom: srcR, right: srcC });
                    const dst = rangeLabel({ top: r, left: c, bottom: r, right: c });
                    if (!this.writable(sheetName, dst)) continue;
                    const input = this.sheet.getInput(sheetName, src);
                    const text = input.startsWith("=")
                        ? shiftFormula(input, r - srcR, c - srcC)
                        : input;
                    this.sheet.setInput(sheetName, dst, text);
                    this.sheet.setFormat(sheetName, dst, this.sheet.explicitFormat(sheetName, src));
                }
            }
        });
    }

    /** The grid's size: the spec's rows and columns, grown to the used cells. */
    private get bounds(): { rows: number; cols: number } {
        const last = lastUsed(this.sheet.usedCells(this.sheetName));
        return {
            rows: Math.max(this.sheet.spec.rows ?? 1, last.row + 1),
            cols: Math.max(this.sheet.spec.cols ?? 1, last.col + 1),
        };
    }

    private readonly filled = (row: number, col: number): boolean =>
        this.sheet.getInput(
            this.sheetName,
            rangeLabel({ top: row, left: col, bottom: row, right: col }),
        ) !== "";

    private get anchor(): CellAddress {
        return { row: this.range.top, col: this.range.left };
    }

    private moveTo(at: CellAddress): void {
        this.range = { top: at.row, left: at.col, bottom: at.row, right: at.col };
    }

    private jump(dr: number, dc: number): void {
        this.moveTo(edge(this.filled, this.bounds, this.anchor, dr, dc));
    }

    private selectRegion(): void {
        const b = this.bounds;
        const region = currentRegion(this.filled, b, this.anchor);
        const single = region.top === region.bottom && region.left === region.right;
        const all = { top: 0, left: 0, bottom: b.rows - 1, right: b.cols - 1 };
        this.range = single || rangeLabel(region) === this.selection ? all : region;
    }

    private format(change: (f: CellFormat) => CellFormat): void {
        for (const addr of addressesIn(this.range)) {
            if (!this.writable(this.sheetName, addr)) continue;
            const f = this.sheet.explicitFormat(this.sheetName, addr);
            this.sheet.setFormat(this.sheetName, addr, change(f));
        }
    }

    private autoSum(): void {
        const { sheetName, range } = this;
        let top = range.top - 1;
        while (
            top >= 0 &&
            typeof this.sheet.getValue(
                sheetName,
                rangeLabel({ top, left: range.left, bottom: top, right: range.left }),
            ) === "number"
        )
            top--;
        if (top + 1 > range.top - 1) return;
        const sum = rangeLabel({
            top: top + 1,
            left: range.left,
            bottom: range.top - 1,
            right: range.left,
        });
        const at = rangeLabel({ ...range, bottom: range.top, right: range.left });
        this.write(sheetName, at, `=SUM(${sum})`);
    }

    private readonly commands: Partial<Record<ShortcutId, () => void>> = {
        fillDown: () => {
            this.fill(true);
        },
        fillRight: () => {
            this.fill(false);
        },
        bold: () => {
            this.format((f) => ({ ...f, bold: !(f.bold ?? false) }));
        },
        currency: () => {
            this.format(({ code: _code, ...f }) => ({ ...f, number: "currency" }));
        },
        percent: () => {
            this.format(({ code: _code, ...f }) => ({ ...f, number: "percent" }));
        },
        number: () => {
            this.format(({ code: _code, ...f }) => ({ ...f, number: "number" }));
        },
        dateFormat: () => {
            this.format(({ code: _code, ...f }) => ({ ...f, number: "date" }));
        },
        autoSum: () => {
            this.autoSum();
        },
        jumpDown: () => {
            this.jump(1, 0);
        },
        jumpUp: () => {
            this.jump(-1, 0);
        },
        jumpLeft: () => {
            this.jump(0, -1);
        },
        jumpRight: () => {
            this.jump(0, 1);
        },
        home: () => {
            this.moveTo({ row: 0, col: 0 });
        },
        end: () => {
            this.moveTo(lastUsed(this.sheet.usedCells(this.sheetName)));
        },
        rowStart: () => {
            this.moveTo({ row: this.range.top, col: 0 });
        },
        selectRow: () => {
            const row = this.range.top;
            this.range = { top: row, left: 0, bottom: row, right: this.bounds.cols - 1 };
        },
        selectColumn: () => {
            const col = this.range.left;
            this.range = { top: 0, left: col, bottom: this.bounds.rows - 1, right: col };
        },
        selectRegion: () => {
            this.selectRegion();
        },
        selectToEdgeDown: () => {
            const to = edge(
                this.filled,
                this.bounds,
                { row: this.range.bottom, col: this.range.left },
                1,
                0,
            );
            this.range = { ...this.range, bottom: Math.max(this.range.top, to.row) };
        },
        fillSelection: () => {
            this.enterTyped(true);
        },
    };

    /** Typing into the active cell, as the grid starts an edit on a typed key. */
    typeInCell(text: string): void {
        this.editing = (this.editing ?? "") + text;
    }

    /**
     * Enters what was typed: in the active cell, or with Ctrl+Enter in every selected cell, with a
     * formula's references moved for each cell as Excel does.
     */
    private enterTyped(everyCell: boolean): boolean {
        const text = this.editing;
        if (text === null) return false;
        this.editing = null;
        const { sheetName, range } = this;
        if (!everyCell) {
            this.write(
                sheetName,
                rangeLabel({ ...range, bottom: range.top, right: range.left }),
                text,
            );
            return true;
        }
        this.sheet.batch(() => {
            for (let r = range.top; r <= range.bottom; r++)
                for (let c = range.left; c <= range.right; c++) {
                    const dst = rangeLabel({ top: r, left: c, bottom: r, right: c });
                    const input = text.startsWith("=")
                        ? shiftFormula(text, r - range.top, c - range.left)
                        : text;
                    this.write(sheetName, dst, input);
                }
        });
        return true;
    }

    private clear(): void {
        this.sheet.batch(() => {
            for (const addr of addressesIn(this.range)) this.write(this.sheetName, addr, "");
        });
    }

    /** Enter in the Name Box: go to a cell or name, or name the selection as the grid does. */
    private nameBoxEnter(text: string): void {
        const name = text.trim();
        if (parseRange(name.replace(/\$/g, "")) || name.includes("!")) {
            this.select(name);
            return;
        }
        const named = this.sheet.resolveName(name);
        if (named) {
            this.sheetName = named.sheet;
            this.range = parseRange(named.range) ?? this.range;
            return;
        }
        this.sheet.defineName(name, this.sheetName, this.selection);
    }

    /** Typing and Enter in the Name Box, which the grid offers next to the formula bar. */
    private nameBoxAction(action: SolutionAction): boolean {
        if (action.do === "click" && action.testid === NAME_BOX) {
            this.nameBox = "";
            return true;
        }
        if (this.nameBox === null) return false;
        if (action.do === "type") {
            this.nameBox += action.text;
            return true;
        }
        if (action.do === "press" && action.key === "Enter") {
            const text = this.nameBox;
            this.nameBox = null;
            this.nameBoxEnter(text);
            return true;
        }
        this.nameBox = null;
        return false;
    }

    /**
     * Plays an action on the sheet. False when it isn't a sheet action this driver knows, or when
     * it tried to write a locked cell, which the grid refuses.
     */
    apply(action: SolutionAction): boolean {
        this.blocked = false;
        const known = this.play(action);
        return known && !this.blocked;
    }

    private play(action: SolutionAction): boolean {
        if (this.nameBoxAction(action)) return true;
        switch (action.do) {
            case "enter":
                this.enter(action.cell, action.text);
                return true;
            case "select":
                this.select(action.range);
                return true;
            case "keys": {
                const command = this.commands[action.shortcut];
                if (!command) return false;
                command();
                return true;
            }
            case "press":
                // Enter enters a typed value; otherwise it only confirms what AutoSum started.
                if (action.key === "Enter") {
                    if (this.enterTyped(false) && this.isCell)
                        this.moveTo({ row: this.range.top + 1, col: this.range.left });
                    return true;
                }
                if (action.key !== "Delete" && action.key !== "Backspace") return false;
                this.clear();
                return true;
            case "type":
            case "click":
                return false;
        }
    }
}

export interface ReplayResult {
    /** Actions neither the sheet nor the format could play. */
    readonly unhandled: readonly SolutionAction[];
}

/** Plays the current step's solution in a session, then presses Check if it hasn't passed. */
export function replayStep(session: StepSession): ReplayResult {
    const { step, format, sheet } = session.state;
    const driver = sheet ? new SheetDriver(sheet, step.start ?? sheet.spec.start ?? "A1") : null;
    const unhandled: SolutionAction[] = [];
    for (const action of step.solution ?? []) {
        let done = driver?.apply(action) ?? false;
        if (!done) {
            const at = driver
                ? { selection: driver.selection, sheet: driver.activeSheet }
                : { selection: step.start ?? "A1", sheet: "Sheet1" };
            done = format?.replay?.(step, action, session, at) ?? false;
        }
        // Typing nobody else takes goes into the active cell, as it does in the grid.
        if (!done && driver && action.do === "type") {
            driver.typeInCell(action.text);
            done = true;
        }
        if (!done) unhandled.push(action);
        if (driver) format?.observe?.(step, session, driver.selection);
    }
    session.runChecks();
    if (!session.state.passed) session.check();
    return { unhandled };
}
