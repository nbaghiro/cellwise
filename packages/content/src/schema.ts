// The content schema: courses group units, units hold exercises, and every exercise is open in any
// order. Slugs are stable because progress and badges are stored against them, so a slug never
// changes once published. An exercise is its metadata plus an ExerciseDefinition from
// @cellwise/exercises: the format, the starting workbook and the steps with their checks.
import type { ExerciseDefinition, StepBase } from "@cellwise/exercises";
import { z } from "zod";

export const Slug = z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lower-case words joined by hyphens");

/** "unit/exercise", such as "formulas/lock-it-with-dollar". */
export const ExerciseId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
export type ExerciseId = z.infer<typeof ExerciseId>;

export const Level = z.enum(["starter", "core", "stretch"]);
export type Level = z.infer<typeof Level>;

export const LEVEL_LABELS: Readonly<Record<Level, string>> = {
    starter: "Starter",
    core: "Core",
    stretch: "Stretch",
};

/** Free exercises are open to everyone; Pro ones need a Pro plan or the trial. */
export const Access = z.enum(["free", "pro"]);
export type Access = z.infer<typeof Access>;

export const HexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #0b3d6e");

/** A Lucide icon name, as the design references write it: "sigma", "chart-column". */
export const IconName = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const Step = z.looseObject({ format: Slug, title: z.string().min(1) });

const Definition = z.object({
    format: Slug,
    sheet: z.record(z.string(), z.unknown()).optional(),
    steps: z.array(Step).min(1, "An exercise needs at least one step"),
});

const isDefinition = (value: unknown): value is ExerciseDefinition =>
    Definition.safeParse(value).success;

/** What an exercise file exports: metadata and the exercise itself. */
export interface ExerciseEntry<S extends StepBase = StepBase> extends ExerciseDefinition<S> {
    /** Stable within its unit; the id is "unit/slug". */
    readonly slug: string;
    readonly title: string;
    /** One line for tables and search results. */
    readonly description: string;
    readonly level: Level;
    readonly minutes: number;
    /** The badge's icon. */
    readonly icon: string;
    readonly access: Access;
}

const Metadata = z.object({
    slug: Slug,
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    level: Level,
    minutes: z.int().min(1).max(60),
    icon: IconName,
    access: Access,
});

export const ExerciseSchema = z
    .custom<ExerciseEntry>(
        (value) => Metadata.safeParse(value).success && isDefinition(value),
        "An exercise needs a slug, title, description, level, minutes, icon, access, format and steps",
    )
    .superRefine((value, ctx) => {
        for (const issue of Metadata.safeParse(value).error?.issues ?? [])
            ctx.addIssue({ code: "custom", message: issue.message, path: issue.path });
        for (const issue of Definition.safeParse(value).error?.issues ?? [])
            ctx.addIssue({ code: "custom", message: issue.message, path: issue.path });
    });

export const UnitSchema = z.object({
    slug: Slug,
    title: z.string().trim().min(1),
    blurb: z.string().trim().min(1),
    icon: IconName,
    /** The unit's badge colour. */
    color: HexColor,
    /** How many exercises the catalogue review plans for the unit. */
    planned: z.int().positive(),
    exercises: z.array(ExerciseSchema),
});
export type Unit = z.infer<typeof UnitSchema>;

export const CourseSchema = z.object({
    slug: Slug,
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    icon: IconName,
    /** The starter course is free; every other course's exercises are Pro after the first. */
    free: z.boolean(),
    units: z.array(Slug).min(1),
});
export type Course = z.infer<typeof CourseSchema>;

export const CatalogSchema = z
    .object({ units: z.array(UnitSchema), courses: z.array(CourseSchema) })
    .superRefine((catalog, ctx) => {
        const units = new Set<string>();
        catalog.units.forEach((unit, u) => {
            if (units.has(unit.slug))
                ctx.addIssue({
                    code: "custom",
                    message: `Unit ${unit.slug} appears twice`,
                    path: ["units", u],
                });
            units.add(unit.slug);
            const slugs = new Set<string>();
            unit.exercises.forEach((ex, e) => {
                if (slugs.has(ex.slug))
                    ctx.addIssue({
                        code: "custom",
                        message: `${unit.slug}/${ex.slug} appears twice`,
                        path: ["units", u, "exercises", e],
                    });
                slugs.add(ex.slug);
            });
            if (unit.exercises.length > unit.planned)
                ctx.addIssue({
                    code: "custom",
                    message: `${unit.slug} has ${String(unit.exercises.length)} exercises; ${String(unit.planned)} are planned`,
                    path: ["units", u, "exercises"],
                });
        });
        const courses = new Set<string>();
        catalog.courses.forEach((course, c) => {
            if (courses.has(course.slug))
                ctx.addIssue({
                    code: "custom",
                    message: `Course ${course.slug} appears twice`,
                    path: ["courses", c],
                });
            courses.add(course.slug);
            for (const slug of course.units)
                if (!units.has(slug))
                    ctx.addIssue({
                        code: "custom",
                        message: `Course ${course.slug} lists ${slug}, which isn't a unit`,
                        path: ["courses", c, "units"],
                    });
        });
    });
export type Catalog = z.infer<typeof CatalogSchema>;

export const exerciseId = (unit: string, exercise: string): ExerciseId => `${unit}/${exercise}`;

/**
 * Free or Pro by the plan rules: everything in a free course, and the first exercise of every
 * unit, is free. check:content compares each exercise's `access` with this.
 */
export function accessByRule(
    catalog: Pick<Catalog, "courses">,
    unit: string,
    index: number,
): Access {
    if (index === 0) return "free";
    return catalog.courses.some((c) => c.free && c.units.includes(unit)) ? "free" : "pro";
}

/** Types an exercise file's default export. */
export function defineExercise<S extends StepBase>(entry: ExerciseEntry<S>): ExerciseEntry<S> {
    return entry;
}
