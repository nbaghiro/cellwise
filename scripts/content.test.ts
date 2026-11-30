// The content package can't import the brand or the database, so the icons it names and the
// listing's imports are checked here.

import { readFileSync } from "node:fs";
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

describe("the light listing", () => {
    it("imports nothing but its own types, so the site never loads exercise bodies", () => {
        const source = readFileSync(
            new URL("../packages/content/src/listing.ts", import.meta.url),
            "utf8",
        );
        const imports = [...source.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
        expect(new Set(imports)).toEqual(new Set(["./listing-of"]));
        expect(source).toMatch(/^import type \{ Listing \} from "\.\/listing-of";$/m);
    });
});
