import {
    API_ROUTES,
    BILLING_ROUTES,
    catalog,
    expect,
    IDS,
    json,
    pending,
    signInAs,
    surface,
    test,
    testEmail,
} from "../../src/support";
import type { Catalog, ExerciseBody } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-CONTENT.

surface("API-CONTENT", () => {
    test("API-CONTENT-01 the catalogue lists outlines without answers", async ({ request }) => {
        const res = await request.get(API_ROUTES.catalog);
        expect(res.status()).toBe(200);
        expect(res.headers()["etag"]).toBeTruthy();
        expect(res.headers()["cache-control"]).toMatch(/max-age|no-cache/);
        const body = await json<Catalog>(res);
        expect(body.courses.map((c) => c.id)).toContain(IDS.starterCourse);
        expect(body.units.map((u) => u.slug)).toContain(IDS.unit);
        for (const unit of body.units) {
            for (const exercise of unit.exercises) {
                expect(Object.keys(exercise).sort(), exercise.id).toEqual(
                    ["format", "free", "id", "level", "minutes", "title"].sort(),
                );
            }
        }
        const text = JSON.stringify(body);
        for (const secret of ['"solution"', '"checks"', '"check"', '"steps"', '"hints"']) {
            expect(text, `the catalogue carries no ${secret}`).not.toContain(secret);
        }
    });

    test("API-CONTENT-02 the same request with If-None-Match answers 304", async ({ request }) => {
        const first = await request.get(API_ROUTES.catalog);
        const etag = first.headers()["etag"] ?? "";
        expect(etag).not.toBe("");
        const again = await request.get(API_ROUTES.catalog, {
            headers: { "If-None-Match": etag },
        });
        expect(again.status()).toBe(304);
        expect(await again.body()).toHaveLength(0);
    });

    test("API-CONTENT-03 a free exercise is served to a signed-out visitor", async ({
        request,
    }) => {
        const res = await request.get(API_ROUTES.exercise(IDS.firstOfUnit));
        expect(res.status()).toBe(200);
        const body = await json<ExerciseBody>(res);
        expect(body.id).toBe(IDS.firstOfUnit);
        expect(body.steps.length).toBeGreaterThan(0);
    });

    test("API-CONTENT-04 a Pro exercise answers 403 to a Free account", async ({ request }) => {
        pending("BILL-GATE");
        await signInAs(request, testEmail(test.info()), { plan: "free" });
        const res = await request.get(API_ROUTES.exercise(IDS.pro));
        expect(res.status()).toBe(403);
        expect(await res.json()).toEqual({ error: "plan_required" });
    });

    test("API-CONTENT-05 a Pro exercise is served on Pro and on the trial", async ({ request }) => {
        pending("BILL-TRIAL");
        await signInAs(request, testEmail(test.info(), "pro"), { plan: "pro" });
        expect((await request.get(API_ROUTES.exercise(IDS.pro))).status()).toBe(200);

        await signInAs(request, testEmail(test.info(), "trial"), { plan: "free" });
        expect((await request.post(BILLING_ROUTES.trial)).status()).toBe(201);
        expect((await request.get(API_ROUTES.exercise(IDS.pro))).status()).toBe(200);
    });

    test("API-CONTENT-06 an unknown exercise answers 404", async ({ request }) => {
        const res = await request.get(API_ROUTES.exercise("formulas/not-real"));
        expect(res.status()).toBe(404);
        expect(await res.json()).toEqual({ error: "not_found" });
    });

    test("API-CONTENT-07 the exercise carries the catalogue's content version", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const { version: catalogVersion } = await catalog(request);
        const res = await request.get(API_ROUTES.exercise(IDS.firstOfUnit));
        const { version } = await json<ExerciseBody>(res);
        expect(version).toBe(catalogVersion);
    });

    test("API-CONTENT-08 the preview of a Pro exercise has its task and sheet, no answers", async ({
        request,
    }) => {
        const res = await request.get(`${API_ROUTES.exercise(IDS.pro)}/preview`);
        expect(res.status()).toBe(200);
        const text = await res.text();
        for (const secret of ['"checks"', '"hints"', '"solution"', '"answer"', '"options"'])
            expect(text, secret).not.toContain(secret);
        const body = JSON.parse(text) as {
            preview: boolean;
            steps: { title: string; task?: unknown; sheet?: unknown }[];
        };
        expect(body.preview).toBe(true);
        expect(body.steps.length).toBeGreaterThan(1);
        const shown = body.steps.filter((s) => s.task !== undefined || s.sheet !== undefined);
        expect(shown).toHaveLength(1);
        expect(shown[0]?.sheet).toBeDefined();
    });
});
