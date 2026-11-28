// The catalogue without exercise bodies: what the web app ships in its bundle. Each exercise keeps
// what lists, search and badges need, and none of its steps, sheets, checks, hints or solutions,
// which the app asks the API for when an exercise opens (ExerciseSchema checks what comes back).
// Importing this file never pulls in the exercises themselves.
import { exerciseId } from "./schema";
import type { Access, Catalog, Level } from "./schema";

export { exerciseId, ExerciseSchema, LEVEL_LABELS } from "./schema";
export type { Access, ExerciseEntry, Level } from "./schema";

export interface OutlineExercise {
    readonly slug: string;
    /** "unit/slug". */
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly icon: string;
    readonly level: Level;
    readonly minutes: number;
    readonly access: Access;
    readonly format: string;
    /** How many steps it has, for "Step n of N" before it loads. */
    readonly steps: number;
}

export interface OutlineUnit {
    readonly slug: string;
    readonly title: string;
    readonly blurb: string;
    readonly icon: string;
    readonly color: string;
    readonly exercises: readonly OutlineExercise[];
}

export interface OutlineCourse {
    readonly slug: string;
    readonly title: string;
    readonly description: string;
    readonly icon: string;
    readonly free: boolean;
    readonly units: readonly string[];
}

export interface CatalogOutline {
    readonly units: readonly OutlineUnit[];
    readonly courses: readonly OutlineCourse[];
}

export function outlineOf(catalog: Catalog): CatalogOutline {
    return {
        units: catalog.units.map((u) => ({
            slug: u.slug,
            title: u.title,
            blurb: u.blurb,
            icon: u.icon,
            color: u.color,
            exercises: u.exercises.map((e) => ({
                slug: e.slug,
                id: exerciseId(u.slug, e.slug),
                title: e.title,
                description: e.description,
                icon: e.icon,
                level: e.level,
                minutes: e.minutes,
                access: e.access,
                format: e.format,
                steps: e.steps.length,
            })),
        })),
        courses: catalog.courses.map((c) => ({
            slug: c.slug,
            title: c.title,
            description: c.description,
            icon: c.icon,
            free: c.free,
            units: [...c.units],
        })),
    };
}
