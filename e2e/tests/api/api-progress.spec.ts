import {
    API_ROUTES,
    fetchBadges,
    complete,
    daysAfter,
    doneOf,
    expect,
    FIXED_NOW,
    IDS,
    json,
    openOf,
    pending,
    progress,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-PROGRESS.

surface("API-PROGRESS", () => {
    test("API-PROGRESS-01 an open is stored and listed", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const res = await request.post(API_ROUTES.starts, {
            data: { exerciseId: IDS.firstOfUnit },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        expect(res.status()).toBe(201);
        expect(await progress(request)).toEqual([
            { exerciseId: IDS.firstOfUnit, openedAt: FIXED_NOW.toISOString(), finishedAt: null },
        ]);
    });

    test("API-PROGRESS-02 a completion finishes the row and earns the badge", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        await request.post(API_ROUTES.starts, { data: { exerciseId: IDS.firstOfUnit } });
        const res = await complete(request, IDS.firstOfUnit);
        expect(res.status()).toBe(201);

        const state = await progress(request);
        expect(openOf(state)).toEqual([]);
        expect(doneOf(state)[IDS.firstOfUnit]).toBe(FIXED_NOW.toISOString());
        const earned = await fetchBadges(request);
        expect(earned.exercises).toEqual([
            { id: IDS.firstOfUnit, earnedAt: FIXED_NOW.toISOString() },
        ]);
    });

    test("API-PROGRESS-03 a second completion keeps one row and the first date", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const later = daysAfter(FIXED_NOW, 2);
        expect((await complete(request, IDS.firstOfUnit)).status()).toBe(201);
        expect((await complete(request, IDS.firstOfUnit, { at: later })).status()).toBe(201);

        const rows = (await progress(request)).filter((e) => e.exerciseId === IDS.firstOfUnit);
        expect(rows).toHaveLength(1);
        expect(rows[0]?.finishedAt).toBe(FIXED_NOW.toISOString());
        const earned = await fetchBadges(request);
        expect(earned.exercises.find((b) => b.id === IDS.firstOfUnit)?.earnedAt).toBe(
            FIXED_NOW.toISOString(),
        );
    });

    test("API-PROGRESS-04 a completion for an unknown exercise answers 400", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const res = await complete(request, "formulas/not-real");
        expect(res.status()).toBe(400);
        expect(await progress(request)).toEqual([]);
    });

    test("API-PROGRESS-05 a Pro completion answers 403 on Free", async ({ request }) => {
        pending("BILL-GATE");
        await signInAs(request, testEmail(test.info()), { plan: "free" });
        const res = await complete(request, IDS.pro);
        expect(res.status()).toBe(403);
        expect(await res.json()).toEqual({ error: "plan_required" });
        expect(doneOf(await progress(request))).toEqual({});
    });

    test("API-PROGRESS-06 a queued write keeps its own time, within bounds", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const earlier = "2026-11-18T09:00:00.000Z";
        const res = await request.post(API_ROUTES.completions, {
            data: { exerciseId: IDS.firstOfUnit, at: earlier },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        expect(res.status()).toBe(201);
        expect(doneOf(await progress(request))[IDS.firstOfUnit]).toBe(earlier);
        expect((await fetchBadges(request)).exercises).toEqual([
            { id: IDS.firstOfUnit, earnedAt: earlier },
        ]);

        const ahead = await request.post(API_ROUTES.starts, {
            data: { exerciseId: "formulas/comparing-values", at: "2027-06-01T00:00:00.000Z" },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        expect((await json<{ openedAt: string }>(ahead)).openedAt).toBe(FIXED_NOW.toISOString());
        const old = await request.post(API_ROUTES.starts, {
            data: { exerciseId: "formulas/joining-text", at: "2020-01-01T00:00:00.000Z" },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        const monthBack = new Date(FIXED_NOW.getTime() - 30 * 86_400_000).toISOString();
        expect((await json<{ openedAt: string }>(old)).openedAt).toBe(monthBack);
    });

    test("API-PROGRESS-07 a body over the limit answers 413", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const res = await request.post(API_ROUTES.starts, {
            data: { exerciseId: IDS.firstOfUnit, padding: "x".repeat(70 * 1024) },
        });
        expect(res.status()).toBe(413);
        expect(await progress(request)).toEqual([]);
    });

    test("API-PROGRESS-08 the merge route is gone", async ({ request }) => {
        await signInAs(request, testEmail(test.info()), { plan: "free" });
        const res = await request.post("/api/v1/progress/merge", {
            data: [{ exerciseId: IDS.firstOfUnit, openedAt: FIXED_NOW, finishedAt: FIXED_NOW }],
        });
        expect(res.status()).toBe(404);
        expect(await progress(request)).toEqual([]);
    });
});
