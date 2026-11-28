// The whole catalogue: the outline with each unit's exercises, validated against the schema when
// it's first read. Unit writers only touch their own units/<slug>/ folder.
import { COURSES, UNITS } from "./outline";
import type { UnitSlug } from "./outline";
import { CatalogSchema, exerciseId } from "./schema";
import type { Catalog, Course, ExerciseEntry, Unit } from "./schema";
import { exercises as charts } from "./units/charts";
import { exercises as conditionalFormatting } from "./units/conditional-formatting";
import { exercises as dataTools } from "./units/data-tools";
import { exercises as datesAndTimes } from "./units/dates-and-times";
import { exercises as dynamicArrays } from "./units/dynamic-arrays";
import { exercises as everydayFunctions } from "./units/everyday-functions";
import { exercises as formatting } from "./units/formatting";
import { exercises as formulas } from "./units/formulas";
import { exercises as gridBasics } from "./units/grid-basics";
import { exercises as keyboard } from "./units/keyboard";
import { exercises as lookups } from "./units/lookups";
import { exercises as pivottables } from "./units/pivottables";
import { exercises as tables } from "./units/tables";
import { exercises as text } from "./units/text";
import { exercises as workbookSetup } from "./units/workbook-setup-and-printing";

const EXERCISES: Readonly<Record<UnitSlug, readonly ExerciseEntry[]>> = {
    "grid-basics": gridBasics,
    formatting,
    "conditional-formatting": conditionalFormatting,
    tables,
    formulas,
    "everyday-functions": everydayFunctions,
    text,
    "dates-and-times": datesAndTimes,
    lookups,
    "data-tools": dataTools,
    "dynamic-arrays": dynamicArrays,
    pivottables,
    charts,
    "workbook-setup-and-printing": workbookSetup,
    keyboard,
};

let parsed: Catalog | null = null;

/** The validated catalogue. Throws with every problem listed if the content doesn't fit the schema. */
export function catalog(): Catalog {
    parsed ??= CatalogSchema.parse({
        units: UNITS.map((u) => ({ ...u, exercises: [...EXERCISES[u.slug]] })),
        courses: COURSES.map((c) => ({ ...c, units: [...c.units] })),
    });
    return parsed;
}

export interface ExerciseRef {
    readonly id: string;
    readonly unit: Unit;
    readonly index: number;
    readonly exercise: ExerciseEntry;
}

export function findUnit(slug: string): Unit | undefined {
    return catalog().units.find((u) => u.slug === slug);
}

export function findCourse(slug: string): Course | undefined {
    return catalog().courses.find((c) => c.slug === slug);
}

/** An exercise by its id, "unit/slug". */
export function findExercise(id: string): ExerciseRef | undefined {
    const [unitSlug, slug] = id.split("/");
    const unit = unitSlug ? findUnit(unitSlug) : undefined;
    const index = unit?.exercises.findIndex((e) => e.slug === slug) ?? -1;
    const exercise = unit?.exercises[index];
    if (!unit || !exercise) return undefined;
    return { id: exerciseId(unit.slug, exercise.slug), unit, index, exercise };
}

/** Every exercise in catalogue order. */
export function allExercises(): ExerciseRef[] {
    return catalog().units.flatMap((unit) =>
        unit.exercises.map((exercise, index) => ({
            id: exerciseId(unit.slug, exercise.slug),
            unit,
            index,
            exercise,
        })),
    );
}
