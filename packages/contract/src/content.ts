import { z } from "zod";
import { ExerciseId } from "./domain";

const Level = z.enum(["starter", "core", "stretch"]);

/** GET /api/v1/catalog: courses, units and exercise outlines, with no steps, checks or solutions. */
export const ContentCatalog = z.object({
    version: z.string().min(1),
    courses: z.array(
        z.object({
            id: z.string().min(1),
            title: z.string().min(1),
            units: z.array(z.string().min(1)),
            free: z.boolean(),
        }),
    ),
    units: z.array(
        z.object({
            slug: z.string().min(1),
            title: z.string().min(1),
            exercises: z.array(
                z.object({
                    id: ExerciseId,
                    title: z.string().min(1),
                    format: z.string().min(1),
                    level: Level,
                    minutes: z.int().positive(),
                    free: z.boolean(),
                }),
            ),
        }),
    ),
});
export type ContentCatalog = z.infer<typeof ContentCatalog>;

/** One step. Each format adds fields of its own, which pass through unchecked here. */
export const ExerciseStepBody = z.looseObject({
    format: z.string().min(1),
    title: z.string().min(1),
});

/**
 * GET /api/v1/exercises/<id>: the whole exercise, or with /preview the read-only view of a Pro
 * exercise, which is one step's task and starting sheet and nothing that checks or answers it.
 */
export const ExerciseBody = z.looseObject({
    id: ExerciseId,
    unit: z.string().min(1),
    title: z.string().min(1),
    format: z.string().min(1),
    free: z.boolean(),
    version: z.string().min(1),
    sheet: z.record(z.string(), z.unknown()).optional(),
    steps: z.array(ExerciseStepBody).min(1),
    preview: z.boolean().optional(),
});
export type ExerciseBody = z.infer<typeof ExerciseBody>;
