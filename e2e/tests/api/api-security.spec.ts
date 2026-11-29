import {
    forgetAccount,
    API_ROUTES,
    expect,
    IDS,
    signInAs,
    signUpWithEmail,
    surface,
    test,
    testEmail,
} from "../../src/support";
import { URLS } from "../../urls";

// Ids from .docs/e2e-surfaces.md, API-SECURITY.

const appOrigin = new URL(URLS.web).origin;
const elsewhere = "https://elsewhere.example";
const isLocal = ["localhost", "127.0.0.1"].includes(new URL(URLS.api).hostname);

surface("API-SECURITY", () => {
    test("API-SECURITY-01 the app's origin is allowed with credentials", async ({ request }) => {
        const preflight = await request.fetch(API_ROUTES.progress, {
            method: "OPTIONS",
            headers: {
                Origin: appOrigin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        });
        expect(preflight.status()).toBeLessThan(300);
        expect(preflight.headers()["access-control-allow-origin"]).toBe(appOrigin);
        expect(preflight.headers()["access-control-allow-credentials"]).toBe("true");
        expect(preflight.headers()["access-control-allow-methods"]).toMatch(/POST/);

        const get = await request.get(API_ROUTES.catalog, { headers: { Origin: appOrigin } });
        expect(get.headers()["access-control-allow-origin"]).toBe(appOrigin);
        expect(get.headers()["access-control-allow-credentials"]).toBe("true");
    });

    test("API-SECURITY-02 another origin gets no CORS headers and can't change state", async ({
        request,
    }) => {
        const get = await request.get(API_ROUTES.catalog, { headers: { Origin: elsewhere } });
        expect(get.headers()["access-control-allow-origin"]).toBeUndefined();
        expect(get.headers()["access-control-allow-credentials"]).toBeUndefined();

        await signInAs(request, testEmail(test.info()));
        const post = await request.post(API_ROUTES.starts, {
            data: { exerciseId: IDS.firstOfUnit },
            headers: { Origin: elsewhere },
        });
        expect(post.status()).toBe(403);
        const state = await request.get(API_ROUTES.progress);
        expect(await state.json()).toEqual([]);
    });

    test("API-SECURITY-03 the session cookie is HttpOnly, Lax and Secure outside local", async ({
        request,
        playwright,
    }) => {
        // A run before this one made the account, and sign-up only sets a cookie for a new one.
        await forgetAccount(playwright, test.info(), testEmail(test.info()));
        const res = await signUpWithEmail(request, testEmail(test.info()), "correct horse 9");
        expect(res.status()).toBe(200);
        const cookies = res
            .headersArray()
            .filter((h) => h.name.toLowerCase() === "set-cookie")
            .map((h) => h.value);
        expect(cookies.length, "the sign-in sets a session cookie").toBeGreaterThan(0);
        for (const cookie of cookies) {
            expect(cookie).toMatch(/;\s*HttpOnly/i);
            expect(cookie).toMatch(/;\s*SameSite=Lax/i);
            if (!isLocal) expect(cookie).toMatch(/;\s*Secure/i);
        }
    });

    test("API-SECURITY-04 responses carry the security headers", async ({ request }) => {
        for (const path of [API_ROUTES.health, API_ROUTES.catalog, "/api/v1/nothing-here"]) {
            const headers = (await request.get(path)).headers();
            expect(headers["x-content-type-options"], path).toBe("nosniff");
            expect(headers["referrer-policy"], path).toBeTruthy();
            expect(headers["x-powered-by"], path).toBeUndefined();
        }
    });
});
