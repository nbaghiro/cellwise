import { catalog, outlineOf } from "@cellwise/content";
import { describe, expect, it } from "vitest";
import { exerciseBadges, parsePublicProfile } from "./public-profile-data";

const T = "2026-11-20T10:00:00.000Z";
const outline = outlineOf(catalog());
const first = catalog().units.find((u) => u.exercises.length > 0);
const firstId = first ? `${first.slug}/${first.exercises[0]?.slug ?? ""}` : "";

describe("exerciseBadges", () => {
    it("keeps well-formed badges and skips the rest", () => {
        expect(
            exerciseBadges({
                exercises: [
                    { id: "a/b", earnedAt: T },
                    { id: "a/c", earnedAt: "not a date" },
                    { id: 4, earnedAt: T },
                    "junk",
                ],
            }),
        ).toEqual({ "a/b": { finishedAt: T } });
        expect(exerciseBadges(null)).toEqual({});
    });
});

describe("parsePublicProfile", () => {
    it("works out the badges against the catalogue", () => {
        const p = parsePublicProfile(
            {
                name: " Ada Lovelace ",
                handle: "ada",
                badges: { exercises: [{ id: firstId, earnedAt: T }], units: [], courses: [] },
            },
            outline,
        );
        expect(p.name).toBe("Ada Lovelace");
        expect(p.view.badges.exercise.earned).toBe(1);
        expect(p.view.recent[0]?.id).toBe(firstId);
    });

    it("falls back to the handle for a blank name and refuses a missing handle", () => {
        expect(parsePublicProfile({ name: "", handle: "ada", badges: {} }, outline).name).toBe(
            "@ada",
        );
        expect(() => parsePublicProfile({ name: "Ada" }, outline)).toThrow();
    });
});
