import {
    API_ROUTES,
    fetchBadges,
    complete,
    daysAfter,
    doneState,
    expect,
    FIXED_NOW,
    IDS,
    json,
    merge,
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
    test("API-PROGRESS-01 a start is stored and listed", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const res = await request.post(API_ROUTES.starts, {
            data: { exercise: IDS.firstOfUnit },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        expect(res.status()).toBe(201);
        const { started, done } = await progress(request);
        expect(started).toEqual({ [IDS.firstOfUnit]: FIXED_NOW.toISOString() });
        expect(done).toEqual({});
    });

    test("API-PROGRESS-02 a completion clears the start and earns the badge", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        await request.post(API_ROUTES.starts, { data: { exercise: IDS.firstOfUnit } });
        const res = await complete(request, IDS.firstOfUnit, {
            hints: 1,
            seconds: 95,
            firstTry: false,
        });
        expect(res.status()).toBe(201);

        const state = await progress(request);
        expect(state.started).toEqual({});
        expect(state.done[IDS.firstOfUnit]).toEqual({
            finishedAt: FIXED_NOW.toISOString(),
            hints: 1,
            seconds: 95,
            firstTry: false,
        });
        const earned = await fetchBadges(request);
        expect(earned.exercises).toEqual([
            { id: IDS.firstOfUnit, earnedAt: FIXED_NOW.toISOString() },
        ]);
    });

    test("API-PROGRESS-03 a second completion adds a row and keeps the first date", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const later = daysAfter(FIXED_NOW, 2);
        expect((await complete(request, IDS.firstOfUnit, { seconds: 200 })).status()).toBe(201);
        expect(
            (await complete(request, IDS.firstOfUnit, { seconds: 80, at: later })).status(),
        ).toBe(201);

        const state = await progress(request);
        expect(state.completions.filter((c) => c.exercise === IDS.firstOfUnit)).toHaveLength(2);
        expect(state.done[IDS.firstOfUnit]?.finishedAt).toBe(FIXED_NOW.toISOString());
        expect(state.done[IDS.firstOfUnit]?.seconds).toBe(200);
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
        expect((await progress(request)).completions).toEqual([]);
    });

    test("API-PROGRESS-05 a Pro completion answers 403 on Free", async ({ request }) => {
        pending("BILL-GATE");
        await signInAs(request, testEmail(test.info()), { plan: "free" });
        const res = await complete(request, IDS.pro);
        expect(res.status()).toBe(403);
        expect(await res.json()).toEqual({ error: "plan_required" });
        expect((await progress(request)).done).toEqual({});
    });

    test("API-PROGRESS-06 merging browser progress is idempotent", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const local = doneState([IDS.firstOfUnit, IDS.starterExercise]);
        local.started[IDS.starterSecond] = FIXED_NOW.toISOString();

        const first = await merge(request, local);
        expect(first.status()).toBe(200);
        const merged = await json<ServerProgress>(first);
        expect(Object.keys(merged.done).sort()).toEqual(
            [IDS.firstOfUnit, IDS.starterExercise].sort(),
        );
        expect(Object.keys(merged.started)).toEqual([IDS.starterSecond]);

        const again = await merge(request, local);
        expect(again.status()).toBe(200);
        expect(await json<ServerProgress>(again)).toEqual(merged);
        expect((await progress(request)).completions).toHaveLength(2);
    });

    test("API-PROGRESS-07 a body over the limit answers 413", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const started: Record<string, string> = {};
        for (let i = 0; i < 40_000; i++) started[`formulas/padding-${String(i)}`] = "2026-11-20";
        const res = await merge(request, { version: 1, started, done: {} });
        expect(res.status()).toBe(413);
        expect((await progress(request)).started).toEqual({});
    });
});
