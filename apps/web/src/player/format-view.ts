// A format's renderer is one file in player/formats/<id>.tsx whose default export is a component
// taking FormatViewProps. The player finds renderers by file name through a lazy glob, so each
// format loads in its own chunk and adding one needs no edit here.
import type {
    ExerciseSheet,
    FormatDefinition,
    Os,
    SessionState,
    StepBase,
    StepSession,
} from "@cellwise/exercises";
import type { Component } from "solid-js";

export interface FormatViewProps {
    /** The step to play; narrow it with the format's is(). */
    readonly step: StepBase;
    readonly format: FormatDefinition;
    /** Drive the footer with pass, fail and note; take over Check or hints with bind. */
    readonly session: StepSession;
    /** The session's state, kept current. */
    readonly state: SessionState;
    /** The step's workbook, or null for steps without one. */
    readonly sheet: ExerciseSheet | null;
    readonly os: Os;
}

export type FormatView = Component<FormatViewProps>;

const VIEWS = import.meta.glob<{ default: FormatView }>("./formats/*.tsx");

const viewId = (path: string) => path.slice(path.lastIndexOf("/") + 1).replace(/\.tsx$/, "");

const LOADERS = new Map(Object.entries(VIEWS).map(([path, load]) => [viewId(path), load]));

/** The renderer for a format, or null when it has none yet. */
export async function loadView(id: string): Promise<FormatView | null> {
    const load = LOADERS.get(id);
    return load ? (await load()).default : null;
}
