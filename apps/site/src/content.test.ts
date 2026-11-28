import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { UNITS } from "./content";

// The site links each exercise by an id derived from its title until the unit folders in
// @cellwise/content are written. Once an exercise file exists, its slug is the one the app routes by,
// so the derived id has to match it.

const UNITS_DIR = fileURLToPath(new URL("../../../packages/content/src/units/", import.meta.url));

const writtenSlugs = (unit: string): string[] => {
    const dir = join(UNITS_DIR, unit);
    return readdirSync(dir)
        .filter((file) => file.endsWith(".ts") && file !== "index.ts" && !file.endsWith(".test.ts"))
        .flatMap((file) => {
            const slug = /\bslug:\s*"([a-z0-9-]+)"/.exec(readFileSync(join(dir, file), "utf8"));
            return slug?.[1] ? [slug[1]] : [];
        });
};

describe("site exercise links", () => {
    it("use the slug of every exercise the content package has written", () => {
        for (const unit of UNITS) {
            const ids = unit.exercises.map((exercise) => exercise.id);
            for (const slug of writtenSlugs(unit.slug))
                expect(ids).toContain(`${unit.slug}/${slug}`);
        }
    });

    it("include the exercise the try-it continues into", () => {
        const formulas = UNITS.find((unit) => unit.slug === "formulas");
        expect(formulas?.exercises.map((exercise) => exercise.id)).toContain(
            "formulas/lock-it-with-dollar",
        );
    });
});
