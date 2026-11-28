import { API_ROUTES, expect, surface, test } from "../../src/support";
import {
    badges,
    catalog,
    complete,
    IDS,
    json,
    me,
    progress,
    signInAs,
    TEST_HEADERS,
    testEmail,
} from "./api-stand-ins";

// Ids from .docs/e2e-surfaces.md, API-ERRORS.

interface Invalid {
    error: string;
    issues: { path: (string | number)[]; message: string }[];
}

const completion = {
    finishedAt: expect.any(String) as unknown,
    hints: expect.any(Number) as unknown,
    seconds: expect.any(Number) as unknown,
    firstTry: expect.any(Boolean) as unknown,
};

surface("API-ERRORS", () => {
    test("API-ERRORS-01 an invalid body answers 400 with the schema's issues", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const bodies: [path: string, body: unknown][] = [
            [API_ROUTES.starts, { exercise: 42 }],
            [API_ROUTES.completions, { exercise: IDS.firstOfUnit, hints: "three" }],
            [API_ROUTES.merge, { version: 1, started: [], done: "all" }],
            [API_ROUTES.checkout, { interval: "weekly" }],
        ];
        for (const [path, body] of bodies) {
            const res = await request.post(path, { data: body });
            expect(res.status(), path).toBe(400);
            const answer = await json<Invalid>(res);
            expect(answer.error, path).toBe("invalid");
            expect(answer.issues.length, path).toBeGreaterThan(0);
            for (const issue of answer.issues) {
                expect(Array.isArray(issue.path), path).toBe(true);
                expect(issue.message, path).not.toBe("");
            }
        }
    });

    test("API-ERRORS-02 an unknown path answers 404 in JSON", async ({ request }) => {
        const res = await request.get("/api/v1/nothing-here");
        expect(res.status()).toBe(404);
        expect(res.headers()["content-type"]).toContain("application/json");
        expect(await res.json()).toEqual({ error: "not_found" });
    });

    test("API-ERRORS-03 an unhandled error answers 500 without a stack", async ({ request }) => {
        const res = await request.get(API_ROUTES.catalog, {
            headers: { [TEST_HEADERS.fault]: "throw" },
        });
        expect(res.status()).toBe(500);
        const text = await res.text();
        expect(JSON.parse(text)).toEqual({ error: "server" });
        expect(text).not.toMatch(/\bat \S+:\d+|node_modules|Error:/);
    });

    test("API-ERRORS-04 every response has its contract shape", async ({ request }) => {
        expect(await (await request.get(API_ROUTES.health)).json()).toEqual({ ok: true });

        const cat = await catalog(request);
        expect(cat).toEqual({
            version: expect.any(String) as unknown,
            courses: expect.arrayContaining([
                {
                    id: expect.any(String) as unknown,
                    title: expect.any(String) as unknown,
                    units: expect.any(Array) as unknown,
                    free: expect.any(Boolean) as unknown,
                },
            ]) as unknown,
            units: expect.any(Array) as unknown,
        });

        await signInAs(request, testEmail(test.info()));
        expect(await me(request)).toEqual({
            id: expect.any(String) as unknown,
            email: expect.any(String) as unknown,
            name: expect.any(String) as unknown,
            handle: expect.any(String) as unknown,
            keyboard: expect.stringMatching(/^(mac|win)$/) as unknown,
            weekly: expect.any(Boolean) as unknown,
            publicProfile: expect.any(Boolean) as unknown,
            plan: expect.stringMatching(/^(free|pro)$/) as unknown,
            trialEndsAt: null,
        });

        expect((await complete(request, IDS.firstOfUnit)).status()).toBe(201);
        const state = await progress(request);
        expect(state).toEqual({
            started: {},
            done: { [IDS.firstOfUnit]: completion },
            completions: [
                { ...completion, exercise: IDS.firstOfUnit, contentVersion: cat.version },
            ],
        });
        expect(await badges(request)).toEqual({
            exercises: [{ id: IDS.firstOfUnit, earnedAt: expect.any(String) as unknown }],
            units: [],
            courses: [],
        });
    });
});
