import { API_ROUTES, expect, surface, test } from "../../src/support";
import {
    complete,
    freshContext,
    IDS,
    json,
    me,
    progress,
    signInAs,
    testEmail,
} from "./api-stand-ins";
import type { Me } from "./api-stand-ins";

// Ids from .docs/e2e-surfaces.md, API-ME.

surface("API-ME", () => {
    test("API-ME-01 a signed-out request answers 401", async ({ request }) => {
        expect((await request.get(API_ROUTES.me)).status()).toBe(401);
    });

    test("API-ME-02 a signed-in request returns the account and its settings", async ({
        request,
    }) => {
        const email = testEmail(test.info());
        await signInAs(request, email, { name: "Ada Lovelace" });
        const res = await request.get(API_ROUTES.me);
        expect(res.status()).toBe(200);
        const body = await json<Me>(res);
        expect(Object.keys(body).sort()).toEqual(
            [
                "email",
                "handle",
                "id",
                "keyboard",
                "name",
                "plan",
                "publicProfile",
                "trialEndsAt",
                "weekly",
            ].sort(),
        );
        expect(body).toMatchObject({
            email,
            name: "Ada Lovelace",
            plan: "free",
            trialEndsAt: null,
        });
        expect(body.id).not.toBe("");
        expect(body.handle).toMatch(/^[a-z0-9-]+$/);
        expect(["mac", "win"]).toContain(body.keyboard);
        expect(typeof body.weekly).toBe("boolean");
        expect(typeof body.publicProfile).toBe("boolean");
    });

    test("API-ME-03 PATCH saves the name, keyboard and toggles", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const changes = {
            name: "Grace Hopper",
            keyboard: "mac",
            weekly: true,
            publicProfile: true,
        };
        const res = await request.patch(API_ROUTES.me, { data: changes });
        expect(res.status()).toBe(200);
        expect(await json<Me>(res)).toMatchObject(changes);
        expect(await me(request)).toMatchObject(changes);

        const bad = await request.patch(API_ROUTES.me, { data: { keyboard: "linux" } });
        expect(bad.status()).toBe(400);
        expect((await me(request)).keyboard).toBe("mac");
    });

    test("API-ME-04 a handle someone else has answers 409", async ({ request, playwright }) => {
        const handle = `taken-${test.info().project.name}`;
        await signInAs(request, testEmail(test.info(), "owner"), { handle });
        const other = await freshContext(playwright, test.info());
        await signInAs(other, testEmail(test.info(), "other"));
        const res = await other.patch(API_ROUTES.me, { data: { handle } });
        expect(res.status()).toBe(409);
        expect((await me(other)).handle).not.toBe(handle);
        expect((await me(request)).handle).toBe(handle);
        await other.dispose();
    });

    test("API-ME-05 DELETE removes the account and ends the session", async ({ request }) => {
        const email = testEmail(test.info());
        const before = await signInAs(request, email);
        expect((await complete(request, IDS.firstOfUnit)).status()).toBe(201);

        const res = await request.delete(API_ROUTES.me);
        expect(res.status()).toBe(204);
        expect((await request.get(API_ROUTES.me)).status()).toBe(401);
        expect((await request.get(API_ROUTES.progress)).status()).toBe(401);

        const after = await signInAs(request, email, { reset: false });
        expect(after.id).not.toBe(before.id);
        expect(await progress(request)).toEqual({ started: {}, done: {}, completions: [] });
    });
});
