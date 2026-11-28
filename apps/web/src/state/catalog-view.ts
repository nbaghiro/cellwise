// The catalogue as the screens read it: courses, units and exercises joined with the learner's
// progress. Badges are worked out here from progress and never stored: an exercise badge from its
// first finish, a unit badge once every exercise in the unit is done, a course badge once every
// unit in the course is. Pure, so it's tested without a browser.
import { exerciseId } from "@cellwise/content";
import type { Access, Catalog, ExerciseEntry, Level } from "@cellwise/content";
import type { Progress } from "./progress-model";

/** As ATTR.state writes it on units and exercises. */
export type ItemState = "new" | "started" | "complete";

export interface ExerciseView {
    /** "unit/exercise", such as "formulas/lock-it-with-dollar". */
    readonly id: string;
    readonly slug: string;
    readonly unitSlug: string;
    readonly unitTitle: string;
    /** The unit's colour, which the exercise badge takes. */
    readonly color: string;
    /** Zero-based position in the unit. */
    readonly index: number;
    /** One-based, for "Formulas, exercise 5". */
    readonly n: number;
    readonly title: string;
    readonly description: string;
    readonly icon: string;
    readonly level: Level;
    readonly minutes: number;
    readonly access: Access;
    readonly format: string;
    readonly steps: number;
    /** The whole exercise, for the player. */
    readonly entry: ExerciseEntry;
    readonly state: ItemState;
    readonly earned: boolean;
    /** The first finish: the postmark date. */
    readonly finishedAt: string | null;
    /** Last opened, while it isn't finished. */
    readonly openedAt: string | null;
}

export interface CourseRef {
    readonly slug: string;
    readonly title: string;
}

export interface UnitView {
    readonly slug: string;
    /** One-based catalogue position, for "Unit 5 of 15". */
    readonly n: number;
    readonly title: string;
    readonly blurb: string;
    readonly icon: string;
    readonly color: string;
    readonly exercises: readonly ExerciseView[];
    /** Exercise badges earned in the unit. */
    readonly done: number;
    readonly total: number;
    readonly minutes: number;
    /** By badges: none, some, or all of them. */
    readonly state: ItemState;
    readonly earned: boolean;
    /** When the last exercise was finished, once the unit badge is earned. */
    readonly earnedAt: string | null;
    /** Every course that includes the unit. */
    readonly courses: readonly CourseRef[];
}

export interface CourseView {
    readonly slug: string;
    readonly title: string;
    readonly description: string;
    readonly icon: string;
    readonly free: boolean;
    readonly units: readonly UnitView[];
    /** Unit badges earned in the course. */
    readonly unitsDone: number;
    /** Exercise badges earned across the course's units. */
    readonly done: number;
    readonly total: number;
    readonly earned: boolean;
    readonly earnedAt: string | null;
}

/** A finished exercise the catalogue no longer has. Kept, and left out of counts. */
export interface RetiredBadge {
    readonly id: string;
    readonly finishedAt: string;
}

export interface Tally {
    readonly earned: number;
    readonly total: number;
}

export interface BadgeTally {
    readonly exercise: Tally;
    readonly unit: Tally;
    readonly course: Tally;
    /** Every kind together, as the top bar counts them. */
    readonly earned: number;
    readonly total: number;
}

export interface LibraryView {
    readonly courses: readonly CourseView[];
    readonly units: readonly UnitView[];
    /** Every exercise in catalogue order. */
    readonly exercises: readonly ExerciseView[];
    /** Started and not finished, most recently opened first. */
    readonly continueList: readonly ExerciseView[];
    /** What to suggest when nothing is started: the catalogue's first exercise. */
    readonly firstPick: ExerciseView | null;
    /** Earned exercise badges, latest first. */
    readonly recent: readonly ExerciseView[];
    readonly badges: BadgeTally;
    readonly retired: readonly RetiredBadge[];
    exercise(id: string): ExerciseView | undefined;
    unit(slug: string): UnitView | undefined;
    course(slug: string): CourseView | undefined;
}

const latest = (times: readonly (string | null)[]): string | null =>
    times.reduce<string | null>(
        (best, t) => (t !== null && (best === null || Date.parse(t) > Date.parse(best)) ? t : best),
        null,
    );

const byStarted = (a: ExerciseView, b: ExerciseView) =>
    Date.parse(b.openedAt ?? "") - Date.parse(a.openedAt ?? "");
const byFinished = (a: ExerciseView, b: ExerciseView) =>
    Date.parse(b.finishedAt ?? "") - Date.parse(a.finishedAt ?? "");

export function buildView(catalog: Catalog, progress: Progress): LibraryView {
    const coursesFor = new Map<string, CourseRef[]>();
    for (const c of catalog.courses)
        for (const slug of c.units) {
            const list = coursesFor.get(slug) ?? [];
            list.push({ slug: c.slug, title: c.title });
            coursesFor.set(slug, list);
        }

    const exercises: ExerciseView[] = [];
    const units: UnitView[] = catalog.units.map((u, ui) => {
        const list = u.exercises.map((e, index): ExerciseView => {
            const id = exerciseId(u.slug, e.slug);
            const finishedAt = progress.done[id]?.finishedAt ?? null;
            const openedAt = finishedAt ? null : (progress.started[id] ?? null);
            const view: ExerciseView = {
                id,
                slug: e.slug,
                unitSlug: u.slug,
                unitTitle: u.title,
                color: u.color,
                index,
                n: index + 1,
                title: e.title,
                description: e.description,
                icon: e.icon,
                level: e.level,
                minutes: e.minutes,
                access: e.access,
                format: e.format,
                steps: e.steps.length,
                entry: e,
                state: finishedAt ? "complete" : openedAt ? "started" : "new",
                earned: finishedAt !== null,
                finishedAt,
                openedAt,
            };
            exercises.push(view);
            return view;
        });
        const done = list.filter((e) => e.earned).length;
        const total = list.length;
        const earned = total > 0 && done === total;
        return {
            slug: u.slug,
            n: ui + 1,
            title: u.title,
            blurb: u.blurb,
            icon: u.icon,
            color: u.color,
            exercises: list,
            done,
            total,
            minutes: list.reduce((sum, e) => sum + e.minutes, 0),
            state: earned ? "complete" : done > 0 ? "started" : "new",
            earned,
            earnedAt: earned ? latest(list.map((e) => e.finishedAt)) : null,
            courses: coursesFor.get(u.slug) ?? [],
        };
    });

    const unitMap = new Map(units.map((u) => [u.slug, u]));
    const courses: CourseView[] = catalog.courses.map((c) => {
        const list = c.units.flatMap((slug) => unitMap.get(slug) ?? []);
        const earned = list.length > 0 && list.every((u) => u.earned);
        return {
            slug: c.slug,
            title: c.title,
            description: c.description,
            icon: c.icon,
            free: c.free,
            units: list,
            unitsDone: list.filter((u) => u.earned).length,
            done: list.reduce((sum, u) => sum + u.done, 0),
            total: list.reduce((sum, u) => sum + u.total, 0),
            earned,
            earnedAt: earned ? latest(list.map((u) => u.earnedAt)) : null,
        };
    });

    const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
    const courseMap = new Map(courses.map((c) => [c.slug, c]));
    const tally = (items: readonly { earned: boolean }[]): Tally => ({
        earned: items.filter((i) => i.earned).length,
        total: items.length,
    });
    const exerciseTally = tally(exercises);
    const unitTally = tally(units);
    const courseTally = tally(courses);

    return {
        courses,
        units,
        exercises,
        continueList: exercises.filter((e) => e.state === "started").sort(byStarted),
        firstPick: exercises[0] ?? null,
        recent: exercises.filter((e) => e.earned).sort(byFinished),
        badges: {
            exercise: exerciseTally,
            unit: unitTally,
            course: courseTally,
            earned: exerciseTally.earned + unitTally.earned + courseTally.earned,
            total: exerciseTally.total + unitTally.total + courseTally.total,
        },
        retired: Object.entries(progress.done)
            .filter(([id]) => !exerciseMap.has(id))
            .map(([id, c]) => ({ id, finishedAt: c.finishedAt })),
        exercise: (id) => exerciseMap.get(id),
        unit: (slug) => unitMap.get(slug),
        course: (slug) => courseMap.get(slug),
    };
}

/** The next exercise in the unit that isn't done, after this one and then from the start. */
export function nextInUnit(view: LibraryView, id: string): ExerciseView | null {
    const ex = view.exercise(id);
    const unit = ex ? view.unit(ex.unitSlug) : undefined;
    if (!ex || !unit) return null;
    const order = [...unit.exercises.slice(ex.index + 1), ...unit.exercises.slice(0, ex.index)];
    return order.find((e) => !e.earned) ?? null;
}

/** What finishing an exercise earned, for the completion moment. */
export interface FinishResult {
    /** False when the exercise was already done: no second badge, the date stays the first. */
    readonly fresh: boolean;
    /** The postmark date. */
    readonly finishedAt: string;
    /** The exercise as it is now. */
    readonly exercise: ExerciseView | null;
    /** The unit, when this finish completed it. */
    readonly unitEarned: UnitView | null;
    /** Each course this finish completed. */
    readonly coursesEarned: readonly CourseView[];
    /** The next exercise in the unit that isn't done, or null when the unit is complete. */
    readonly next: ExerciseView | null;
}

export function finishResult(
    before: LibraryView,
    after: LibraryView,
    id: string,
    finishedAt: string,
): FinishResult {
    const was = before.exercise(id);
    const now = after.exercise(id) ?? null;
    const unitBefore = was ? before.unit(was.unitSlug) : undefined;
    const unitAfter = now ? after.unit(now.unitSlug) : undefined;
    return {
        fresh: !(was?.earned ?? false) && now !== null,
        finishedAt,
        exercise: now,
        unitEarned: unitAfter?.earned && !unitBefore?.earned ? unitAfter : null,
        coursesEarned: after.courses.filter((c) => c.earned && !before.course(c.slug)?.earned),
        next: nextInUnit(after, id),
    };
}
