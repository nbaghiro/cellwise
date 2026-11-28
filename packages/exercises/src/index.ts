// Exercise formats (step types), the checks that decide when a step is done, and the player's
// state. Formats live one per file in src/formats and are found by a glob in the consumer, or
// imported directly as "@cellwise/exercises/formats/<id>".
export * from "./checks";
export * from "./core/features";
export { defineFormat, idleLine, isFormatDefinition } from "./core/format";
export type { FormatDefinition, FormatFamily, FormatSpec } from "./core/format";
export { describeReads, HINT_LABELS, hintCells, hintLevel, readsOf, stepHint } from "./core/hints";
export type { Hint, HintLevel } from "./core/hints";
export { isShortcutId, SHORTCUTS, shortcutChord, shortcutLabel } from "./core/keys";
export type { Os, ShortcutId } from "./core/keys";
export { FormatLoader, FormatRegistry, formatIdFromPath } from "./core/registry";
export { replayStep, SheetDriver } from "./core/replay";
export type { ReplayResult } from "./core/replay";
export { runChecks, watchChecks } from "./core/runner";
export type { CheckWatch, RunOptions, StepOutcome } from "./core/runner";
export { StepSession } from "./core/session";
export type {
    Feedback,
    FeedbackState,
    SessionOptions,
    SessionState,
    StepHandlers,
} from "./core/session";
export { createSheet, ExerciseSheet, pagesOf, splitRef } from "./core/sheet";
export type {
    CellInput,
    ResolvedRef,
    SheetOptions,
    SheetPage,
    SheetSpec,
    TableSpec,
} from "./core/sheet";
export { code, fillMessage, fillTemplate, messageText, plainText, richParts } from "./core/text";
export type { Message, RichPart, RichText } from "./core/text";
export type * from "./core/types";
export {
    DEFAULT_TOLERANCE,
    sameText,
    sameValue,
    showValue,
    toCellValue,
    valueText,
} from "./core/values";
export type { CompareOptions, Scalar } from "./core/values";
