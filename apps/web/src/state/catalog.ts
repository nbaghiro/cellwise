// The catalogue view over @cellwise/content and the learner's progress, kept current as either
// changes. Screens read library() and the lookups; the player calls openExercise and
// finishExercise.
import { catalog as contentCatalog } from "@cellwise/content";
import type { Catalog } from "@cellwise/content";
import { createMemo, createRoot, createSignal } from "solid-js";
import { buildView, finishResult } from "./catalog-view";
import type { CourseView, ExerciseView, FinishResult, LibraryView, UnitView } from "./catalog-view";
import { progress, recordFinish, recordOpen } from "./progress";

const [source, setSource] = createSignal<Catalog>(contentCatalog());

/** Replaces the catalogue, such as with the one the API serves to the learner's plan. */
export function setCatalog(next: Catalog): void {
    setSource(next);
}

const view = createRoot(() => createMemo(() => buildView(source(), progress())));

/** Courses, units and exercises with what's done, badges earned and Continue. */
export const library = (): LibraryView => view();

export const findExerciseView = (id: string): ExerciseView | undefined => view().exercise(id);
export const findUnitView = (slug: string): UnitView | undefined => view().unit(slug);
export const findCourseView = (slug: string): CourseView | undefined => view().course(slug);

/** Every badge earned, of every kind: the top bar's count. */
export const badgeCount = (): number => view().badges.earned;

/** Records that the learner opened an exercise, so it shows as started and in Continue. */
export function openExercise(id: string): void {
    recordOpen(id);
}

/**
 * Records a finish and says what it earned: the exercise badge on a first finish, and the unit and
 * course badges it completed. Doing an earned exercise again keeps the first date.
 */
export function finishExercise(id: string): FinishResult {
    const before = view();
    const finishedAt = recordFinish(id);
    return finishResult(before, buildView(source(), progress()), id, finishedAt);
}
