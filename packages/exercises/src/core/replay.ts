// Plays solution actions without a browser, for check:content and the server re-check. Sheet
// actions (enter, select and the fill and format shortcuts) are handled here; anything else goes to
// the step's format, and an action nobody handles is reported.
import { shiftFormula } from "@cellwise/engine";
import { addressesIn, parseRange, rangeLabel } from "@cellwise/grid/model";
import type { CellFormat, CellRange } from "@cellwise/grid/model";
import type { ShortcutId } from "./keys";
import type { StepSession } from "./session";
import type { ExerciseSheet } from "./sheet";
import { splitRef } from "./sheet";
import type { SolutionAction } from "./types";

/** A selection and the sheet it's on, moved by select actions as in the grid. */
export class SheetDriver {
    private sheetName: string;
    private range: CellRange;
    readonly sheet: ExerciseSheet;

    constructor(sheet: ExerciseSheet, start = "A1") {
        this.sheet = sheet;
        this.sheetName = sheet.firstSheet;
        this.range = parseRange(start) ?? { top: 0, left: 0, bottom: 0, right: 0 };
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
        this.sheet.setInput(
            sheetName,
            rangeLabel({ ...range, bottom: range.top, right: range.left }),
            text,
        );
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

    private format(change: (f: CellFormat) => CellFormat): void {
        for (const addr of addressesIn(this.range)) {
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
        this.sheet.setInput(sheetName, at, `=SUM(${sum})`);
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
            this.format((f) => ({ ...f, number: "currency" }));
        },
        percent: () => {
            this.format((f) => ({ ...f, number: "percent" }));
        },
        number: () => {
            this.format((f) => ({ ...f, number: "integer" }));
        },
        autoSum: () => {
            this.autoSum();
        },
    };

    /** Plays an action on the sheet. False when it isn't a sheet action this driver knows. */
    apply(action: SolutionAction): boolean {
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
        const done = driver?.apply(action) ?? false;
        if (!done && !(format?.replay?.(step, action, session) ?? false)) unhandled.push(action);
    }
    session.runChecks();
    if (!session.state.passed) session.check();
    return { unhandled };
}
