import { describe, expect, it } from "vitest";
import { deriveBadges } from "./badges";
import { shippedContent } from "./catalog";
import type { Content } from "./catalog";

const day = (n: number) => new Date(Date.UTC(2026, 10, n, 12)).toISOString();
const content = shippedContent();
const formulas = content.exercises.filter((e) => e.unit.slug === "formulas").map((e) => e.id);
const finished = (ids: readonly string[], at = (i: number) => day(1 + i)) =>
    ids.map((exerciseId, i) => ({ exerciseId, openedAt: at(i), finishedAt: at(i) }));

/** The shipped content with one more exercise in Formulas, live from `since`. */
function grown(since: string): Content {
    const model = content.exercise(formulas[0] ?? "");
    if (!model) throw new Error("Formulas has no exercises");
    const added = { ...model, id: "formulas/added", since: new Date(since) };
    const exercises = [...content.exercises, added];
    return {
        ...content,
        exercises,
        exercise: (id) => exercises.find((e) => e.id === id),
    };
}

describe("badges from progress", () => {
    it("gives exercise badges their first finish, oldest first", () => {
        const badges = deriveBadges(
            [
                { exerciseId: formulas[1] ?? "", openedAt: day(9), finishedAt: day(3) },
                { exerciseId: formulas[0] ?? "", openedAt: day(9), finishedAt: day(2) },
                { exerciseId: formulas[2] ?? "", openedAt: day(9), finishedAt: null },
            ],
            content,
        );
        expect(badges.exercises).toEqual([
            { id: formulas[0], earnedAt: day(2) },
            { id: formulas[1], earnedAt: day(3) },
        ]);
        expect(badges.units).toEqual([]);
    });

    it("earns a unit badge on the day its last exercise is finished", () => {
        const badges = deriveBadges(finished(formulas), content);
        expect(badges.units).toEqual([{ slug: "formulas", earnedAt: day(formulas.length) }]);
    });

    it("never earns a unit with no exercises, or a course that includes one", () => {
        const badges = deriveBadges(finished(formulas), content);
        expect(badges.units.map((u) => u.slug)).not.toContain("grid-basics");
        expect(badges.courses).toEqual([]);
    });

    it("keeps a unit badge when a later release adds an exercise", () => {
        const badges = deriveBadges(finished(formulas), grown(day(28)));
        expect(badges.units).toEqual([{ slug: "formulas", earnedAt: day(formulas.length) }]);
        expect(badges.exercises.map((b) => b.id)).not.toContain("formulas/added");
    });

    it("doesn't earn the unit when the new exercise came before the last finish", () => {
        const badges = deriveBadges(finished(formulas), grown(day(1)));
        expect(badges.units).toEqual([]);
    });

    it("marks retired exercises and leaves unknown ids out", () => {
        const retired: Content = { ...content, retired: new Set(["formulas/gone"]) };
        const badges = deriveBadges(finished(["formulas/gone", "formulas/never-was"]), retired);
        expect(badges.exercises).toEqual([
            { id: "formulas/gone", earnedAt: day(1), retired: true },
        ]);
    });
});
