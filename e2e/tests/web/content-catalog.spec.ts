import { expect, surface, test } from "../../src/support";
import { loadCatalog } from "./content-support";

// Ids from .docs/e2e-surfaces.md, CONTENT-CATALOG: the launch catalogue from catalog-review.md
// section 5, read from the exported catalogue (see content-support.ts). These check data, not a
// screen, so they run once, in the desktop web project.

const UNITS: [string, number][] = [
    ["Grid basics", 14],
    ["Formatting", 10],
    ["Conditional formatting", 9],
    ["Tables", 10],
    ["Formulas", 14],
    ["Everyday functions", 14],
    ["Text", 12],
    ["Dates and times", 10],
    ["Lookups", 13],
    ["Data tools", 13],
    ["Dynamic arrays", 14],
    ["PivotTables", 14],
    ["Charts", 13],
    ["Workbook setup and printing", 11],
    ["Keyboard", 12],
];

const FORMATS = [
    "concept",
    "guided",
    "predict",
    "explore",
    "fix",
    "challenge",
    "assemble",
    "choice",
    "format",
    "clean",
    "chart",
    "pivot",
    "drill",
    "run",
    "case",
    "exam-task",
];

surface("CONTENT-CATALOG", () => {
    test.beforeEach(() => {
        test.skip(test.info().project.name !== "web", "Catalogue data is checked once");
    });

    test("CONTENT-CATALOG-01 the catalogue has the 15 launch units in order", () => {
        const titles = loadCatalog().units.map((u) => u.title);
        expect(titles).toEqual(UNITS.map(([title]) => title));
    });

    test("CONTENT-CATALOG-02 there are 183 exercises, split by unit as reviewed", () => {
        const units = loadCatalog().units;
        expect(units.map((u) => [u.title, u.exercises.length])).toEqual(UNITS);
        expect(units.reduce((n, u) => n + u.exercises.length, 0)).toBe(183);
    });

    test("CONTENT-CATALOG-03 the launch courses are there, with Excel starter free", () => {
        const catalog = loadCatalog();
        const courses = catalog.courses;
        expect(courses.map((c) => c.title).sort()).toEqual(
            [
                "Data analysis",
                "Excel Associate exam practice",
                "Excel foundations",
                "Excel starter",
                "Keyboard only",
            ].sort(),
        );
        expect(courses.filter((c) => c.free).map((c) => c.title)).toEqual(["Excel starter"]);
        const titleOf = (slug: string) => catalog.units.find((u) => u.slug === slug)?.title;
        const analysis = courses.find((c) => c.title === "Data analysis");
        expect(analysis?.units.map(titleOf).sort()).toEqual(
            ["Charts", "Conditional formatting", "Dynamic arrays", "PivotTables", "Tables"].sort(),
        );
        const slugs = new Set(catalog.units.map((u) => u.slug));
        for (const course of courses)
            for (const unit of course.units)
                expect(slugs, `${course.title}: ${unit}`).toContain(unit);
    });

    test("CONTENT-CATALOG-04 every unit but Keyboard ends with a case", () => {
        for (const unit of loadCatalog().units) {
            const last = unit.exercises.at(-1);
            if (unit.title === "Keyboard") expect(last?.format, unit.title).not.toBe("case");
            else expect(last?.format, unit.title).toBe("case");
        }
    });

    test("CONTENT-CATALOG-05 every exercise has a stable id and full metadata", () => {
        const ids = new Set<string>();
        for (const unit of loadCatalog().units) {
            expect(unit.color, unit.title).not.toBe("");
            expect(unit.icon, unit.title).not.toBe("");
            for (const exercise of unit.exercises) {
                const where = `${unit.title}: ${exercise.id}`;
                expect(exercise.id, where).toMatch(new RegExp(`^${unit.slug}/[a-z0-9-]+$`));
                expect(ids.has(exercise.id), `${where} is a duplicate`).toBe(false);
                ids.add(exercise.id);
                expect(exercise.title.trim(), where).not.toBe("");
                expect(FORMATS, where).toContain(exercise.format);
                expect(exercise.formatIcon, where).not.toBe("");
                expect(exercise.level, where).not.toBe("");
                expect(exercise.minutes, where).toBeGreaterThan(0);
            }
        }
        expect(ids.size).toBe(183);
    });
});
