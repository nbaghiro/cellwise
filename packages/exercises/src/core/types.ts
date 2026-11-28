// The shape of an exercise: a format, a starting workbook and steps, each with its checks, hints
// and a solution written as the actions a person takes. Formats add their own fields to a step.
import type { Check } from "../checks/types";
import type { ShortcutId } from "./keys";
import type { SheetSpec } from "./sheet";
import type { Message, RichText } from "./text";

/** A solution step as UI actions, the same ones the e2e suite plays. */
export type SolutionAction =
    | { readonly do: "enter"; readonly cell: string; readonly text: string }
    | { readonly do: "select"; readonly range: string }
    | { readonly do: "keys"; readonly shortcut: ShortcutId }
    | { readonly do: "press"; readonly key: string }
    | { readonly do: "type"; readonly text: string }
    | {
          readonly do: "click";
          readonly testid: string;
          readonly attr?: string;
          readonly value?: string;
      };

/** A row in a step's key list: what it does, and the keys, such as ["Fill down", "[[fillDown]]"]. */
export type KeyTip = readonly [label: string, keys: RichText];

export type StepLayout = "split" | "wide" | "center";

export interface StepBase {
    /** The format that plays this step. Usually the exercise's; a case mixes them. */
    readonly format: string;
    readonly title: string;
    /** Shown above the title; the format's kicker when left out. */
    readonly kicker?: string;
    readonly task?: RichText;
    /** The idea behind the step, shown under the task. */
    readonly concept?: RichText;
    readonly keys?: readonly KeyTip[];
    /**
     * The workbook: a fresh one from a spec, "keep" for the sheet as the previous step left it,
     * or the exercise's starting workbook when left out.
     */
    readonly sheet?: SheetSpec | "keep";
    /** The active cell when the step opens, also when the sheet is kept. */
    readonly start?: string;
    /** What decides a pass. Formats that judge on their own (choice, predict) may leave it out. */
    readonly checks?: readonly Check[];
    /** Shown when the step passes; "Correct." when left out. */
    readonly pass?: Message;
    /** Cells marked right when the step passes. */
    readonly cells?: readonly string[];
    /** Up to three hints, from a nudge to the answer. */
    readonly hints?: readonly RichText[];
    /** The footer line before anything happens; the format's when left out. */
    readonly idle?: string;
    readonly solution?: readonly SolutionAction[];
    readonly layout?: StepLayout;
}

export interface ExerciseDefinition<S extends StepBase = StepBase> {
    /** The main format, which gives the exercise its icon and label. */
    readonly format: string;
    /** The starting workbook for steps that don't bring their own. */
    readonly sheet?: SheetSpec;
    readonly steps: readonly S[];
}

export type CellMark = "ok" | "wrong" | "target" | "suspect";
