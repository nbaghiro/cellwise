// The content package can't import the brand or the database, so the icons it names and the
// exercises the seed opens are checked here.

import { isIconName } from "@cellwise/brand";
import { catalog, COURSES, findExercise, UNITS } from "../packages/content/src/index";
import { DEMO_PROGRESS } from "../packages/db/src/seed-data";
import { describe, expect, it } from "vitest";

describe("the content outline", () => {
    it("validates against the schema", () => {
        expect(catalog().units.map((u) => u.slug)).toEqual(UNITS.map((u) => u.slug));
    });

    it.each([...UNITS, ...COURSES].map((x) => [x.title, x.icon] as const))(
        "%s uses a brand icon",
        (_, name) => {
            expect(isIconName(name), name).toBe(true);
        },
    );

    it("names a brand icon on every exercise", () => {
        for (const unit of catalog().units)
            for (const ex of unit.exercises)
                expect(isIconName(ex.icon), `${unit.slug}/${ex.slug}`).toBe(true);
    });

    it("seeds the demo account with exercises the catalogue has", () => {
        for (const { exerciseId } of DEMO_PROGRESS)
            expect(findExercise(exerciseId)?.id, exerciseId).toBe(exerciseId);
    });
});
