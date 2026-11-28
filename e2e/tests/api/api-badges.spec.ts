import {
    API_ROUTES,
    fetchBadges,
    catalog,
    doneState,
    expect,
    FIXED_NOW,
    freshContext,
    IDS,
    json,
    merge,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";
import type { Catalog, ServerBadges } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-BADGES.

const exercisesIn = (cat: Catalog, slug: string) =>
    cat.units.find((u) => u.slug === slug)?.exercises.map((e) => e.id) ?? [];

surface("API-BADGES", () => {
    test("API-BADGES-01 badges follow completions for exercises, units and courses", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const cat = await catalog(request);
        const starter = cat.courses.find((c) => c.id === IDS.starterCourse);
        expect(starter, "the starter course").toBeDefined();
        const courseIds = (starter?.units ?? []).flatMap((slug) => exercisesIn(cat, slug));
        // Every starter exercise, plus one exercise of Formulas: no Formulas unit badge.
        const ids = [...courseIds, IDS.firstOfUnit];
        expect((await merge(request, doneState(ids))).status()).toBe(200);

        const earned = await fetchBadges(request);
        expect(earned.exercises.map((b) => b.id).sort()).toEqual([...ids].sort());
        for (const badge of earned.exercises) expect(Date.parse(badge.earnedAt)).not.toBeNaN();
        expect(earned.units.map((u) => u.slug).sort()).toEqual([...(starter?.units ?? [])].sort());
        expect(earned.courses.map((c) => c.id)).toEqual([IDS.starterCourse]);
        expect(earned.exercises.find((b) => b.id === courseIds[0])?.earnedAt).toBe(
            FIXED_NOW.toISOString(),
        );
    });

    test("API-BADGES-02 a unit badge stays earned when the unit gains an exercise", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const cat = await catalog(request);
        const unit = exercisesIn(cat, IDS.unit);
        expect((await merge(request, doneState(unit))).status()).toBe(200);
        expect((await fetchBadges(request)).units.map((u) => u.slug)).toContain(IDS.unit);

        const added = `${IDS.unit}/added-in-a-release`;
        const headers = { [TEST_HEADERS.content]: `add=${added}` };
        const grown = await json<Catalog>(await request.get(API_ROUTES.catalog, { headers }));
        expect(exercisesIn(grown, IDS.unit)).toContain(added);

        const after = await json<ServerBadges>(await request.get(API_ROUTES.badges, { headers }));
        expect(after.units.map((u) => u.slug)).toContain(IDS.unit);
        expect(after.exercises.map((b) => b.id)).not.toContain(added);
    });

    test("API-BADGES-03 a retired exercise's badge comes back marked retired", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        expect((await merge(request, doneState([IDS.firstOfUnit]))).status()).toBe(200);
        const headers = { [TEST_HEADERS.content]: `retire=${IDS.firstOfUnit}` };
        const res = await request.get(API_ROUTES.badges, { headers });
        expect(res.status()).toBe(200);
        const earned = await json<ServerBadges>(res);
        expect(earned.exercises).toEqual([
            { id: IDS.firstOfUnit, earnedAt: FIXED_NOW.toISOString(), retired: true },
        ]);
    });

    test("API-BADGES-04 a public profile answers 200 while on and 404 when off", async ({
        request,
        playwright,
    }) => {
        const handle = `public-${test.info().project.name}`;
        await signInAs(request, testEmail(test.info()), {
            name: "Ada Lovelace",
            handle,
            publicProfile: true,
        });
        expect((await merge(request, doneState([IDS.firstOfUnit]))).status()).toBe(200);

        const visitor = await freshContext(playwright, test.info());
        const on = await visitor.get(API_ROUTES.profile(handle));
        expect(on.status()).toBe(200);
        const body = await json<{ name: string; handle: string; badges: ServerBadges }>(on);
        expect(body.name).toBe("Ada Lovelace");
        expect(body.handle).toBe(handle);
        expect(body.badges.exercises.map((b) => b.id)).toEqual([IDS.firstOfUnit]);

        await request.patch(API_ROUTES.me, { data: { publicProfile: false } });
        const off = await visitor.get(API_ROUTES.profile(handle));
        expect(off.status()).toBe(404);
        expect(await off.json()).toEqual({ error: "not_found" });
        await visitor.dispose();
    });
});
