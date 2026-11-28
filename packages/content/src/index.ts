// Courses, units and exercises as typed data, validated by the content checker.
import { z } from "zod";

export const ExerciseId = z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/);
export type ExerciseId = z.infer<typeof ExerciseId>;
