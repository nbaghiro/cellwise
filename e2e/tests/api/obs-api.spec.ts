import {
    API_ROUTES,
    complete,
    expect,
    IDS,
    sentryEvents,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, OBS-API.

const fault = { [TEST_HEADERS.fault]: "throw" };

surface("OBS-API", () => {
    test("OBS-API-01 an API error reaches the Sentry stand-in with its request id", async ({
        request,
    }) => {
        const res = await request.get(API_ROUTES.catalog, { headers: fault });
        expect(res.status()).toBe(500);
        const id = res.headers()["x-request-id"] ?? "";
        expect(id, "every response carries a request id").not.toBe("");

        const events = await sentryEvents(request, { request: id });
        expect(events).toHaveLength(1);
        const [event] = events;
        expect(event?.release).toMatch(/\S/);
        expect(event?.request?.id).toBe(id);
        expect(event?.request?.route).toBe(API_ROUTES.catalog);
        expect(event?.exception).toBeTruthy();
    });

    test("OBS-API-02 API error events carry no personal data", async ({ request }) => {
        const email = testEmail(test.info());
        const user = await signInAs(request, email, { plan: "pro" });
        const cellText = "Quarterly bonus for Ada";
        const res = await complete(request, IDS.pro, {
            sheet: { A9: cellText, E2: "=D2*$G$1" },
            headers: fault,
        });
        expect(res.status()).toBe(500);
        const id = res.headers()["x-request-id"] ?? "";

        const events = await sentryEvents(request, { request: id });
        expect(events).toHaveLength(1);
        const text = JSON.stringify(events);
        const { cookies } = await request.storageState();
        expect(cookies.length).toBeGreaterThan(0);
        for (const secret of [email, cellText, "=D2*$G$1", ...cookies.map((c) => c.value)]) {
            expect(text, "the event leaves out personal data and answers").not.toContain(secret);
        }
        // The user is identified by id only, so the error can still be followed up.
        expect(events[0]?.user).toEqual({ id: user.id });
    });
});
