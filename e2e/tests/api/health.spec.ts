import { API_ROUTES, expect, pending, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-HEALTH.

test.describe("API-HEALTH Health check", () => {
    pending("API-HEALTH");

    test("API-HEALTH-01 the health check answers", async ({ request }) => {
        const res = await request.get(API_ROUTES.health);
        expect(res.status()).toBe(200);
        expect(await res.json()).toEqual({ ok: true });
    });

    test("API-HEALTH-02 a database outage answers 503", ({ request }) => {
        pending("M6");
        expect(request).toBeTruthy();
    });
});
