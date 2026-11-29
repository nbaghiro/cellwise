import {
    API_ROUTES,
    BILLING_ROUTES,
    complete,
    expect,
    IDS,
    json,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";
import {
    ApiError,
    Badges,
    BillingRedirect,
    BillingStatus,
    ContentCatalog,
    ExerciseBody,
    Health,
    ProgressRecord,
    PublicProfile,
    User,
} from "@cellwise/contract";
import type { APIResponse } from "@playwright/test";

/** A zod schema from @cellwise/contract, as far as this check needs it. */
interface Schema {
    safeParse(value: unknown): { error?: { issues: readonly unknown[] } };
}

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
            [API_ROUTES.starts, { exerciseId: "formulas/order-of-operations", at: "soon" }],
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
        /** Parses a response with its zod schema from @cellwise/contract, failing on any issue. */
        const check = async (res: APIResponse, schema: Schema, label: string) => {
            const parsed = schema.safeParse(await res.json());
            expect(parsed.error?.issues ?? [], label).toEqual([]);
        };
        await check(await request.get(API_ROUTES.health), Health, "health");
        await check(await request.get(API_ROUTES.catalog), ContentCatalog, "catalog");
        await check(
            await request.get(API_ROUTES.exercise(IDS.firstOfUnit)),
            ExerciseBody,
            "exercise",
        );
        await check(
            await request.get(`${API_ROUTES.exercise(IDS.pro)}/preview`),
            ExerciseBody,
            "preview",
        );
        await check(await request.get(API_ROUTES.exercise(IDS.pro)), ApiError, "403 body");
        await check(await request.get("/api/v1/no-such-route"), ApiError, "404 body");
        await check(await request.get(API_ROUTES.me), ApiError, "401 body");

        const handle = `errors-${test.info().project.name}`;
        await signInAs(request, testEmail(test.info()), { handle, customer: true });
        await check(await request.get(API_ROUTES.me), User, "me");
        expect((await complete(request, IDS.firstOfUnit)).status()).toBe(201);
        await check(await request.get(API_ROUTES.progress), ProgressRecord, "progress");
        await check(await request.get(API_ROUTES.badges), Badges, "badges");
        await check(await request.get(API_ROUTES.profile(handle)), PublicProfile, "profile");
        await check(await request.get(BILLING_ROUTES.status), BillingStatus, "billing status");
        await check(
            await request.post(API_ROUTES.checkout, { data: { interval: "month" } }),
            BillingRedirect,
            "checkout",
        );
        await check(await request.post(API_ROUTES.portal), BillingRedirect, "portal");
        await check(
            await request.post(API_ROUTES.starts, { data: { not: "an exercise" } }),
            ApiError,
            "400 body",
        );
    });
});
