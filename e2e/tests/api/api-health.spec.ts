import {
    API_ROUTES,
    expect,
    pending,
    requireStandIns,
    test,
    TEST_HEADERS,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-HEALTH.

test.describe("API-HEALTH Health check", () => {
    pending("API-HEALTH");

    test("API-HEALTH-01 the health check answers", async ({ request }) => {
        const res = await request.get(API_ROUTES.health);
        expect(res.status()).toBe(200);
        expect(await res.json()).toEqual({ ok: true, db: expect.stringMatching(/^(up|skipped)$/) });
    });

    test("API-HEALTH-02 a database outage answers 503", async ({ request }) => {
        pending("API-DB");
        requireStandIns();
        const res = await request.get(API_ROUTES.health, {
            headers: { [TEST_HEADERS.fault]: "db" },
        });
        expect(res.status()).toBe(503);
        expect(await res.json()).toEqual({ ok: false, db: "down" });
        // The outage is per request: the next check reads the database again.
        expect((await request.get(API_ROUTES.health)).status()).toBe(200);
    });
});
