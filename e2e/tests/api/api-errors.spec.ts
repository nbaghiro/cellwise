import {
    API_ROUTES,
    fetchBadges,
    catalog,
    complete,
    expect,
    IDS,
    json,
    me,
    progress,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-ERRORS.

interface Invalid {
    error: string;
    issues: { path: (string | number)[]; message: string }[];
}

surface("API-ERRORS", () => {
    test("API-ERRORS-01 an invalid body answers 400 with the schema's issues", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const bodies: [path: string, body: unknown][] = [
            [API_ROUTES.starts, { exerciseId: 42 }],
            [API_ROUTES.completions, { exerciseId: "Not an id" }],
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
        expect(await (await request.get(API_ROUTES.health)).json()).toMatchObject({ ok: true });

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
            handle: null,
            keyboard: expect.stringMatching(/^(mac|windows)$/) as unknown,
            plan: expect.stringMatching(/^(free|trial|pro)$/) as unknown,
            trialEndsAt: null,
            proUntil: null,
            createdAt: expect.any(String) as unknown,
        });

        expect((await complete(request, IDS.firstOfUnit)).status()).toBe(201);
        const state = await progress(request);
        expect(state).toEqual([
            {
                exerciseId: IDS.firstOfUnit,
                openedAt: expect.any(String) as unknown,
                finishedAt: expect.any(String) as unknown,
            },
        ]);
        expect(await fetchBadges(request)).toEqual({
            exercises: [{ id: IDS.firstOfUnit, earnedAt: expect.any(String) as unknown }],
            units: [],
            courses: [],
        });
    });
});
