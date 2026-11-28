import { describe, expect, it } from "vitest";
import { catalog, findExercise } from "./catalog";
import { COURSES, UNITS } from "./outline";
import { accessByRule, CatalogSchema, defineExercise, ExerciseSchema } from "./schema";

const exercise = defineExercise({
    slug: "order-of-operations",
    title: "Order of operations",
    description: "Why =2+3*4 is 14, and where brackets change it.",
    level: "starter",
    minutes: 5,
    icon: "parentheses",
    access: "free",
    format: "predict",
    steps: [{ format: "predict", title: "What does it return?" }],
});

const unit = (slug: string, exercises: unknown[] = [], planned = 3) => ({
    slug,
    title: slug,
    blurb: "A unit.",
    icon: "sigma",
    color: "#0b3d6e",
    planned,
    exercises,
});

const course = (slug: string, units: string[], free = false) => ({
    slug,
    title: slug,
    description: "A course.",
    icon: "sprout",
    free,
    units,
});

describe("the launch outline", () => {
    it("has the 15 launch units in order, with what each plans", () => {
        expect(UNITS.map((u) => u.title)).toEqual([
            "Grid basics",
            "Formatting",
            "Conditional formatting",
            "Tables",
            "Formulas",
            "Everyday functions",
            "Text",
            "Dates and times",
            "Lookups",
            "Data tools",
            "Dynamic arrays",
            "PivotTables",
            "Charts",
            "Workbook setup and printing",
            "Keyboard",
        ]);
        expect(UNITS.reduce((n, u) => n + u.planned, 0)).toBe(183);
    });

    it("has the five launch courses, with only Excel starter free", () => {
        expect(COURSES.map((c) => c.title)).toEqual([
            "Excel starter",
            "Excel foundations",
            "Excel Associate exam practice",
            "Keyboard only",
            "Data analysis",
        ]);
        expect(COURSES.filter((c) => c.free).map((c) => c.slug)).toEqual(["starter"]);
    });

    it("validates as a catalogue", () => {
        expect(catalog().courses).toHaveLength(5);
        expect(new Set(catalog().units.map((u) => u.color)).size).toBe(15);
    });
});

describe("the content schema", () => {
    it("accepts a complete exercise and finds it by id", () => {
        expect(ExerciseSchema.safeParse(exercise).success).toBe(true);
        const parsed = CatalogSchema.parse({ units: [unit("formulas", [exercise])], courses: [] });
        expect(parsed.units[0]?.exercises[0]).toBe(exercise);
        expect(findExercise("formulas/not-there")).toBeUndefined();
    });

    it.each([
        ["a bad slug", { ...exercise, slug: "Order Of" }],
        ["no steps", { ...exercise, steps: [] }],
        ["zero minutes", { ...exercise, minutes: 0 }],
        ["an unknown level", { ...exercise, level: "expert" }],
        ["an unknown access", { ...exercise, access: "paid" }],
        ["a step without a title", { ...exercise, steps: [{ format: "predict" }] }],
    ])("rejects an exercise with %s", (_, value) => {
        expect(ExerciseSchema.safeParse(value).success).toBe(false);
    });

    it("rejects duplicates, too many exercises and courses with unknown units", () => {
        const twice = { units: [unit("formulas", [exercise, exercise])], courses: [] };
        expect(CatalogSchema.safeParse(twice).success).toBe(false);
        const many = {
            units: [unit("formulas", [exercise], 0 + 1), unit("formulas")],
            courses: [],
        };
        expect(CatalogSchema.safeParse(many).success).toBe(false);
        const over = {
            units: [unit("formulas", [exercise, { ...exercise, slug: "b" }], 1)],
            courses: [],
        };
        expect(CatalogSchema.safeParse(over).success).toBe(false);
        const lost = {
            units: [unit("formulas")],
            courses: [course("core", ["formulas", "lookups"])],
        };
        expect(CatalogSchema.safeParse(lost).success).toBe(false);
        expect(
            CatalogSchema.safeParse({ units: [unit("x"), unit("x")], courses: [] }).success,
        ).toBe(false);
        expect(
            CatalogSchema.safeParse({
                units: [unit("x")],
                courses: [course("a", ["x"]), course("a", ["x"])],
            }).success,
        ).toBe(false);
    });

    it("works out Free or Pro by the plan rules", () => {
        const courses = [
            course("starter", ["grid-basics"], true),
            course("core", ["grid-basics", "formulas"]),
        ];
        expect(accessByRule({ courses }, "grid-basics", 5)).toBe("free");
        expect(accessByRule({ courses }, "formulas", 0)).toBe("free");
        expect(accessByRule({ courses }, "formulas", 4)).toBe("pro");
    });
});
