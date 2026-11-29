import { isIconName } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import { LISTING } from "@cellwise/content/listing";

// The launch catalogue as the site needs it, read from the light listing in @cellwise/content, so
// the unit pages always match the written units.

export type Format =
    | "concept"
    | "guided"
    | "predict"
    | "explore"
    | "choice"
    | "assemble"
    | "fix"
    | "challenge"
    | "format"
    | "clean"
    | "chart"
    | "pivot"
    | "drill"
    | "run"
    | "case"
    | "exam-task";

export const FORMAT_LABELS: Record<Format, string> = {
    concept: "Concept",
    guided: "Guided",
    predict: "Predict",
    explore: "Explore",
    choice: "Choice",
    assemble: "Build the formula",
    fix: "Fix the sheet",
    challenge: "Challenge",
    format: "Format",
    clean: "Clean",
    chart: "Chart",
    pivot: "PivotTable",
    drill: "Drill",
    run: "Timed run",
    case: "Case",
    "exam-task": "Exam task",
};

export interface Exercise {
    /** "unit/exercise", the id the app routes by. */
    id: string;
    title: string;
    format: Format;
    minutes: number;
    /** Free accounts can play it. */
    free: boolean;
}

export interface Unit {
    slug: string;
    name: string;
    icon: IconName;
    color: string;
    summary: string;
    exercises: Exercise[];
    minutes: number;
}

export interface Course {
    id: string;
    name: string;
    free: boolean;
    units: string[];
}

export const COURSES: Course[] = LISTING.courses.map((course) => ({
    id: course.slug,
    name: course.title,
    free: course.free,
    units: [...course.units],
}));

const isFormat = (value: string): value is Format => Object.hasOwn(FORMAT_LABELS, value);

const formatOf = (value: string): Format => {
    if (!isFormat(value)) throw new Error(`No label for the ${value} format`);
    return value;
};

const iconFor = (name: string): IconName => {
    if (!isIconName(name)) throw new Error(`No icon ${name} in @cellwise/brand`);
    return name;
};

export const UNITS: Unit[] = LISTING.units.map(({ slug, title, blurb, icon, color, ...unit }) => {
    const exercises = unit.exercises.map((e) => ({
        id: e.id,
        title: e.title,
        format: formatOf(e.format),
        minutes: e.minutes,
        free: e.free,
    }));
    const minutes = exercises.reduce((sum, exercise) => sum + exercise.minutes, 0);
    return { slug, name: title, icon: iconFor(icon), color, summary: blurb, exercises, minutes };
});

export const EXERCISE_COUNT = UNITS.reduce((sum, unit) => sum + unit.exercises.length, 0);

export const unitBySlug = (slug: string): Unit | undefined =>
    UNITS.find((unit) => unit.slug === slug);

/** A unit the page names in its own code, so a missing one is a build error. */
export function getUnit(slug: string): Unit {
    const unit = unitBySlug(slug);
    if (!unit) throw new Error(`No unit ${slug}`);
    return unit;
}

export const coursesWith = (slug: string): Course[] =>
    COURSES.filter((course) => course.units.includes(slug));
