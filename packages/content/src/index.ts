// Courses, units and exercises as typed data, validated against the content schema.
export { allExercises, catalog, findCourse, findExercise, findUnit } from "./catalog";
export type { ExerciseRef } from "./catalog";
export { checkCatalog, checkExercise, checkOutline } from "./checker";
export type {
    CheckerOptions,
    ContentProblem,
    ContentReport,
    ExportedCatalog,
    ExportedExercise,
    ExportedStep,
    ExportedUnit,
} from "./checker";
export { outlineOf } from "./catalog-outline";
export type {
    CatalogOutline,
    OutlineCourse,
    OutlineExercise,
    OutlineUnit,
} from "./catalog-outline";
export { listingOf } from "./listing-of";
export type { ListedCourse, ListedExercise, ListedUnit, Listing } from "./listing-of";
export { COURSES, UNITS } from "./outline";
export type { CourseOutline, UnitOutline, UnitSlug } from "./outline";
export {
    Access,
    accessByRule,
    CatalogSchema,
    CourseSchema,
    defineExercise,
    ExerciseId,
    exerciseId,
    ExerciseSchema,
    HexColor,
    IconName,
    LEVEL_LABELS,
    Level,
    Slug,
    UnitSchema,
} from "./schema";
export type { Catalog, Course, ExerciseEntry, Unit } from "./schema";
