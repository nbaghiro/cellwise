// A format is one file in src/formats/<id>.ts whose default export is defineFormat({...}). It
// carries the label, icon and kicker the app shows, the rules for how its steps are judged, a
// sample exercise for the /dev/formats harness, and any logic its renderer needs that must also run
// on the server.
import type { StepSession } from "./session";
import type { ExerciseDefinition, SolutionAction, StepBase } from "./types";

/** Where the replayed sheet's selection is when a format plays an action. */
export interface ReplayAt {
    /** Such as "D2:D9", or "A1" when nothing was selected. */
    readonly selection: string;
    readonly sheet: string;
}

export type FormatFamily = "learn" | "apply" | "drill" | "prove";

export interface FormatSpec<S extends StepBase> {
    /** Matches the file name: src/formats/predict.ts has id "predict". */
    readonly id: string;
    readonly label: string;
    /** Lucide icon name, such as "footprints". */
    readonly icon: string;
    /** Shown above each step's title, such as "Do it" or "Predict". */
    readonly kicker: string;
    readonly family: FormatFamily;
    readonly description: string;
    /** Needs a keyboard and a wide screen; phones get a note instead. */
    readonly desktopOnly?: boolean;
    /** False for read-only steps such as a concept card: Continue is ready straight away. */
    readonly checked?: boolean;
    /** True when checks run on every edit and pass the step as soon as they hold. */
    readonly live?: boolean;
    /** False when an exercise led by this format offers no hints, as a case doesn't. */
    readonly hints?: boolean;
    /** Minutes on the header clock for an exercise led by this format, or null for none. */
    readonly clock?: (exercise: ExerciseDefinition) => number | null;
    /** The footer line before anything happens. */
    readonly idle?: (step: S) => string;
    /** The exercise /dev/formats/<id> plays. */
    readonly sample: ExerciseDefinition;
    /** Authoring problems with a step, for check:content. Empty when it's fine. */
    readonly validate?: (step: S) => readonly string[];
    /**
     * Plays one solution action without a browser, for check:content. Return false for an action
     * the format doesn't handle; sheet actions are handled before this is asked.
     */
    readonly replay?: (
        step: S,
        action: SolutionAction,
        session: StepSession,
        at: ReplayAt,
    ) => boolean;
    /** Called after every replayed action with the sheet's selection, for goals that read it. */
    readonly observe?: (step: S, session: StepSession, selection: string) => void;
}

export interface FormatDefinition<S extends StepBase = StepBase> extends FormatSpec<S> {
    readonly checked: boolean;
    readonly live: boolean;
    readonly desktopOnly: boolean;
    /** Builds a step of this format, filling in `format`. */
    step(def: Omit<S, "format">): S;
    /** Narrows a step to this format's shape. */
    is(step: StepBase): step is S;
}

export function defineFormat<S extends StepBase>(spec: FormatSpec<S>): FormatDefinition<S> {
    return {
        ...spec,
        checked: spec.checked ?? true,
        live: spec.live ?? true,
        desktopOnly: spec.desktopOnly ?? false,
        step: (def) => ({ ...def, format: spec.id }) as S,
        is: (step): step is S => step.format === spec.id,
    };
}

export function isFormatDefinition(value: unknown): value is FormatDefinition {
    if (typeof value !== "object" || value === null) return false;
    const v = value as Partial<FormatDefinition>;
    return (
        typeof v.id === "string" &&
        typeof v.label === "string" &&
        typeof v.step === "function" &&
        typeof v.sample === "object"
    );
}

/** The idle footer line for a step. */
export function idleLine(format: FormatDefinition, step: StepBase): string {
    if (step.idle) return step.idle;
    if (format.idle) return format.idle(step);
    return format.checked
        ? "Work in the sheet. Your answer is checked as you go."
        : "Read it, then continue.";
}
