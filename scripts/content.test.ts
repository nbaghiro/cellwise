// The content package can't import the brand, so the icons it names are checked here.

import { isIconName } from "@cellwise/brand";
import { catalog, COURSES, UNITS } from "../packages/content/src/index";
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
});
