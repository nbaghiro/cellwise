import { describe, expect, it } from "vitest";
import { ApiError, BadgeAward, CompletionInput, ExerciseId, Handle, Health, User } from "./index";

describe("the contract", () => {
    it.each(["formulas/lock-it-with-dollar", "grid-basics/move-around", "a/b"])(
        "accepts the exercise id %s",
        (id) => {
            expect(ExerciseId.safeParse(id).success).toBe(true);
        },
    );

    it.each(["formulas", "Formulas/x", "a/b/c", "a//b", "-a/b", "a/b-"])(
        "rejects the exercise id %s",
        (id) => {
            expect(ExerciseId.safeParse(id).success).toBe(false);
        },
    );

    it("rejects handles with capitals, spaces or edge underscores", () => {
        expect(Handle.safeParse("naib_b").success).toBe(true);
        for (const bad of ["Naib", "na ib", "_naib", "ab"]) {
            expect(Handle.safeParse(bad).success).toBe(false);
        }
    });

    it("describes health and error bodies", () => {
        expect(Health.parse({ ok: false, db: "down" })).toEqual({ ok: false, db: "down" });
        expect(ApiError.safeParse({ error: "teapot" }).success).toBe(false);
        expect(
            ApiError.parse({ error: "invalid", issues: [{ path: ["a", 0], message: "Required" }] }),
        ).toBeTruthy();
    });

    it("requires whole numbers for hints and seconds", () => {
        const base = {
            exerciseId: "a/b",
            contentVersion: "1",
            hintsUsed: 0,
            seconds: 1,
            firstTry: true,
        };
        expect(CompletionInput.safeParse(base).success).toBe(true);
        expect(CompletionInput.safeParse({ ...base, seconds: 1.5 }).success).toBe(false);
        expect(CompletionInput.safeParse({ ...base, hintsUsed: -1 }).success).toBe(false);
    });

    it("parses a user and a badge with ISO timestamps", () => {
        const user = User.parse({
            id: "1e573960-7b55-48f8-a153-9eca7444cc34",
            name: "Demo learner",
            handle: "demo",
            keyboard: "mac",
            weekly: false,
            publicProfile: true,
            plan: "trial",
            trialEndsAt: "2026-12-11T00:00:00.000Z",
            createdAt: "2026-11-27T10:00:00+00:00",
        });
        expect(user.plan).toBe("trial");
        expect(
            BadgeAward.safeParse({
                kind: "unit",
                id: "formulas",
                earnedAt: "yesterday",
                retired: false,
            }).success,
        ).toBe(false);
    });
});
