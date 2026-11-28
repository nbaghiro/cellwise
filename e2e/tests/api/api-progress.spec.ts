import {
    API_ROUTES,
    fetchBadges,
    complete,
    daysAfter,
    doneOf,
    doneState,
    expect,
    FIXED_NOW,
    IDS,
    json,
    merge,
    openOf,
    pending,
    progress,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";
import type { ServerProgress } from "../../src/support";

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

    test("API-PROGRESS-06 merging browser progress is idempotent and earns its badges", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const finished = [IDS.firstOfUnit, "formulas/joining-text"];
        const local = doneState(finished);
        local.started["formulas/comparing-values"] = FIXED_NOW.toISOString();

        const first = await merge(request, local);
        expect(first.status()).toBe(200);
        const merged = await json<ServerProgress>(first);
        expect(Object.keys(doneOf(merged)).sort()).toEqual([...finished].sort());
        expect(openOf(merged)).toEqual(["formulas/comparing-values"]);
        expect((await fetchBadges(request)).exercises.map((b) => b.id).sort()).toEqual(
            [...finished].sort(),
        );

        const again = await merge(request, local);
        expect(again.status()).toBe(200);
        expect(await json<ServerProgress>(again)).toEqual(merged);
    });

    test("API-PROGRESS-07 a body over the limit answers 413", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const started: Record<string, string> = {};
        for (let i = 0; i < 40_000; i++) started[`formulas/padding-${String(i)}`] = "2026-11-20";
        const res = await merge(request, { version: 1, started, done: {} });
        expect(res.status()).toBe(413);
        expect(await progress(request)).toEqual([]);
    });

    test("API-PROGRESS-08 a merge drops unknown ids and, on Free, Pro finishes", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()), { plan: "free" });
        const old = "2020-01-01T00:00:00.000Z";
        const res = await request.post(API_ROUTES.merge, {
            data: [
                { exerciseId: IDS.pro, openedAt: old, finishedAt: old },
                { exerciseId: "formulas/not-real", openedAt: old, finishedAt: old },
            ],
        });
        expect(res.status()).toBe(200);
        expect(await json<ServerProgress>(res)).toEqual([
            { exerciseId: IDS.pro, openedAt: old, finishedAt: null },
        ]);
        expect((await fetchBadges(request)).exercises).toEqual([]);
    });
});
