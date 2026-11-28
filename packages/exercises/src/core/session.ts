// The player's state for one run through an exercise, with no DOM: which step is current, its
// sheet, the footer's feedback, misses and hints. Live formats pass as soon as their checks hold;
// the others wait for Check. A format renderer drives it through pass, fail and note, and can take
// over Check or the hints with bind.
import { idleLine } from "./format";
import type { FormatDefinition } from "./format";
import { stepHint } from "./hints";
import type { Hint, HintLevel } from "./hints";
import { hintLevel } from "./hints";
import { runChecks, watchChecks } from "./runner";
import type { CheckWatch, StepOutcome } from "./runner";
import { createSheet } from "./sheet";
import type { ExerciseSheet, SheetOptions } from "./sheet";
import type { Message } from "./text";
import type { CellMark, ExerciseDefinition, StepBase } from "./types";

/** "idle" before anything happens and for hints and notes; "live" while checks run on edits. */
export type FeedbackState = "idle" | "live" | "ok" | "bad";

export interface Feedback {
    readonly state: FeedbackState;
    readonly kind: "idle" | "note" | "hint" | "live" | "pass" | "miss";
    /** Null shows the idle line. */
    readonly message: Message | null;
    readonly idle: string;
}

export interface SessionState {
    readonly index: number;
    readonly total: number;
    readonly step: StepBase;
    readonly format: FormatDefinition | null;
    readonly sheet: ExerciseSheet | null;
    readonly passed: boolean;
    readonly misses: number;
    readonly hints: number;
    readonly hintLevel: number;
    readonly hint: Hint | null;
    readonly hintAvailable: boolean;
    /** Whether each step so far passed without a miss. */
    readonly firstTry: readonly boolean[];
    readonly feedback: Feedback;
    readonly primary: { readonly label: string; readonly enabled: boolean };
    /** Marks on the sheet by cell, such as { D2: "ok" }. */
    readonly marks: Readonly<Record<string, CellMark>>;
    readonly done: boolean;
    readonly seconds: number;
}

export interface StepHandlers {
    /** Replaces the default Check: judge the step, then call pass, fail or note. */
    readonly check?: () => void;
    /** Replaces the default hint text for a level. Return null to use the default. */
    readonly hint?: (level: HintLevel) => Hint | null;
}

export interface SessionOptions {
    readonly formats: (id: string) => FormatDefinition | undefined;
    readonly sheet?: SheetOptions;
    /** False turns hints off for every step, as a case does. */
    readonly hints?: boolean;
    readonly now?: () => number;
    readonly onDone?: (state: SessionState) => void;
}

const CORRECT: Message = { lead: "Correct." };

export class StepSession {
    private current: SessionState;
    private readonly listeners = new Set<(state: SessionState) => void>();
    private handlers: StepHandlers = {};
    private watch: CheckWatch | null = null;
    private initial: ExerciseSheet | null = null;
    private stepMissed = false;
    private outcome: StepOutcome | null = null;
    private readonly startedAt: number;
    private readonly clock: () => number;

    readonly exercise: ExerciseDefinition;
    private readonly options: SessionOptions;

    constructor(exercise: ExerciseDefinition, options: SessionOptions) {
        this.exercise = exercise;
        this.options = options;
        if (!exercise.steps.length) throw new Error("An exercise needs at least one step");
        this.clock = options.now ?? (() => Date.now());
        this.startedAt = this.clock();
        this.current = this.enter(0, null, {
            misses: 0,
            hints: 0,
            firstTry: [],
        });
    }

    get state(): SessionState {
        return this.current;
    }

    subscribe(listener: (state: SessionState) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private set(patch: Partial<SessionState>): void {
        this.current = { ...this.current, ...patch };
        for (const listener of this.listeners) listener(this.current);
    }

    private enter(
        index: number,
        prev: ExerciseSheet | null,
        totals: Pick<SessionState, "misses" | "hints" | "firstTry">,
    ): SessionState {
        this.watch?.stop();
        this.watch = null;
        this.handlers = {};
        this.stepMissed = false;
        this.outcome = null;
        const step = this.exercise.steps[index] ?? this.exercise.steps[0];
        if (!step) throw new Error("An exercise needs at least one step");
        const format = this.options.formats(step.format) ?? null;
        const sheet = this.sheetFor(step, prev);
        this.initial = sheet?.clone() ?? null;
        const checked = format?.checked ?? true;
        const last = index === this.exercise.steps.length - 1;
        const idle = format ? idleLine(format, step) : "Read it, then continue.";
        const state: SessionState = {
            ...totals,
            index,
            total: this.exercise.steps.length,
            step,
            format,
            sheet,
            passed: !checked,
            hintLevel: 0,
            hint: null,
            hintAvailable: checked && this.hasHints(step),
            firstTry: checked ? totals.firstTry : withAt(totals.firstTry, index, true),
            feedback: { state: "idle", kind: "idle", message: null, idle },
            primary: { label: checked ? "Check" : last ? "Finish" : "Continue", enabled: true },
            marks: {},
            done: false,
            seconds: 0,
        };
        if (checked && format?.live !== false && step.checks?.length && sheet) {
            const checks = step.checks;
            this.watch = watchChecks(
                checks,
                sheet,
                (outcome) => {
                    this.outcome = outcome;
                    if (this.current.passed) return;
                    if (outcome.ok) this.pass(step.pass, outcome);
                    else if (outcome.first)
                        this.set({
                            feedback: {
                                ...this.current.feedback,
                                state: "live",
                                kind: "live",
                                message: outcome.first.message,
                            },
                        });
                },
                this.initial ? { initial: this.initial } : {},
            );
        }
        return state;
    }

    private sheetFor(step: StepBase, prev: ExerciseSheet | null): ExerciseSheet | null {
        const base = this.exercise.sheet;
        if (step.sheet === "keep")
            return prev ?? (base ? createSheet(base, this.options.sheet) : null);
        const spec = step.sheet ?? base;
        return spec ? createSheet(spec, this.options.sheet) : null;
    }

    private hasHints(step: StepBase): boolean {
        if (this.options.hints === false) return false;
        return !!step.hints?.length || !!step.checks?.length || !!this.handlers.hint;
    }

    /** Lets the current step's renderer take over Check or the hints. Returns an undo. */
    bind(handlers: StepHandlers): () => void {
        const index = this.current.index;
        this.handlers = handlers;
        this.set({
            hintAvailable:
                (this.current.format?.checked ?? true) &&
                !this.current.passed &&
                this.hasHints(this.current.step),
        });
        return () => {
            if (this.current.index === index) this.handlers = {};
        };
    }

    /** Runs the step's checks now, without changing the feedback. */
    runChecks(): StepOutcome | null {
        const { step, sheet } = this.current;
        if (!step.checks?.length || !sheet) return null;
        this.outcome = runChecks(step.checks, sheet, this.initial ? { initial: this.initial } : {});
        return this.outcome;
    }

    /** Passes the step. */
    pass(message: Message = CORRECT, outcome: StepOutcome | null = null): void {
        if (this.current.passed) return;
        const { step, index, total } = this.current;
        const cells = step.cells ?? outcome?.passed ?? [];
        const marks: Record<string, CellMark> = { ...this.current.marks };
        for (const c of cells) marks[c] = "ok";
        this.set({
            passed: true,
            hintAvailable: false,
            firstTry: withAt(this.current.firstTry, index, !this.stepMissed),
            feedback: { ...this.current.feedback, state: "ok", kind: "pass", message },
            primary: { label: index === total - 1 ? "Finish" : "Continue", enabled: true },
            marks,
        });
    }

    /** Counts a miss and says why. Cells given are marked wrong. */
    fail(message: Message, cells: readonly string[] = []): void {
        if (this.current.passed) return;
        this.stepMissed = true;
        const marks: Record<string, CellMark> = {};
        for (const [c, m] of Object.entries(this.current.marks)) if (m === "ok") marks[c] = m;
        for (const c of cells) marks[c] = "wrong";
        this.set({
            misses: this.current.misses + 1,
            feedback: { ...this.current.feedback, state: "bad", kind: "miss", message },
            marks,
        });
    }

    /** A neutral line that isn't a miss, such as "Pick an answer first." Null goes back to idle. */
    note(message: Message | null): void {
        this.set({
            feedback: {
                ...this.current.feedback,
                state: "idle",
                kind: message ? "note" : "idle",
                message,
            },
        });
    }

    mark(cell: string, mark: CellMark | null): void {
        const marks = Object.fromEntries(
            Object.entries(this.current.marks).filter(([c]) => c !== cell),
        );
        if (mark) marks[cell] = mark;
        this.set({ marks });
    }

    setPrimary(label: string, enabled = true): void {
        this.set({ primary: { label, enabled } });
    }

    /** What Check does: the renderer's handler, or the step's checks. */
    check(): void {
        if (this.current.passed) return;
        if (this.handlers.check) {
            this.handlers.check();
            return;
        }
        const outcome = this.runChecks();
        if (!outcome) return;
        if (outcome.ok) this.pass(this.current.step.pass, outcome);
        else if (outcome.first) this.fail(outcome.first.message, outcome.first.cells);
    }

    /** The footer's main button: Check, then Continue or Finish. */
    primary(): void {
        if (this.current.done) return;
        if (this.current.passed) this.next();
        else this.check();
    }

    hint(): void {
        if (!this.current.hintAvailable) return;
        const level = this.current.hintLevel + 1;
        const failure = (this.runChecks() ?? this.outcome)?.first ?? null;
        const hint =
            this.handlers.hint?.(hintLevel(level)) ??
            stepHint(this.current.step, level, failure, this.current.sheet);
        this.set({
            hintLevel: level,
            hints: this.current.hints + 1,
            hint,
            feedback: {
                ...this.current.feedback,
                state: "idle",
                kind: "hint",
                message: hint.message,
            },
        });
    }

    next(): void {
        const { index, total, sheet, misses, hints, firstTry } = this.current;
        if (index >= total - 1) {
            this.finish();
            return;
        }
        this.current = this.enter(index + 1, sheet, { misses, hints, firstTry });
        for (const listener of this.listeners) listener(this.current);
    }

    private finish(): void {
        this.watch?.stop();
        this.watch = null;
        this.set({ done: true, seconds: Math.round((this.clock() - this.startedAt) / 1000) });
        this.options.onDone?.(this.current);
    }

    destroy(): void {
        this.watch?.stop();
        this.watch = null;
        this.listeners.clear();
    }
}

function withAt(list: readonly boolean[], index: number, value: boolean): boolean[] {
    const out = [...list];
    out[index] = value;
    return out;
}
