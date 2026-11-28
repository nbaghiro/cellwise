import { API_ROUTES, expect, surface, test } from "../../src/support";
import {
    BILLING_ROUTES,
    checkoutCompleted,
    freshContext,
    json,
    me,
    postWebhook,
    signInAs,
    testEmail,
} from "./api-stand-ins";

// Ids from .docs/e2e-surfaces.md, API-BILLING.

surface("API-BILLING", () => {
    test("API-BILLING-01 checkout returns a Checkout URL, and 401 signed out", async ({
        request,
        playwright,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const res = await request.post(API_ROUTES.checkout, { data: { interval: "yearly" } });
        expect(res.status()).toBe(200);
        const { url } = await json<{ url: string }>(res);
        expect(() => new URL(url)).not.toThrow();

        const visitor = await freshContext(playwright, test.info());
        const signedOut = await visitor.post(API_ROUTES.checkout, { data: { interval: "yearly" } });
        expect(signedOut.status()).toBe(401);
        await visitor.dispose();
    });

    test("API-BILLING-02 portal returns a portal URL, and 409 without a customer", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info(), "customer"), {
            plan: "pro",
            customer: true,
        });
        const res = await request.post(API_ROUTES.portal);
        expect(res.status()).toBe(200);
        const { url } = await json<{ url: string }>(res);
        expect(() => new URL(url)).not.toThrow();

        await signInAs(request, testEmail(test.info(), "new"), { plan: "free" });
        const none = await request.post(API_ROUTES.portal);
        expect(none.status()).toBe(409);
    });

    test("API-BILLING-03 the webhook needs a signature, not a session", async ({
        request,
        playwright,
    }) => {
        const user = await signInAs(request, testEmail(test.info()));
        const stripe = await freshContext(playwright, test.info());
        const event = checkoutCompleted(`evt_${user.id}_paid`, user);

        const unsigned = await stripe.post(API_ROUTES.webhook, { data: event });
        expect(unsigned.status()).toBe(400);
        expect((await me(request)).plan).toBe("free");

        // No cookie, no origin and no CSRF token: only the Stripe signature.
        const signed = await postWebhook(stripe, event);
        expect(signed.status()).toBe(200);
        expect((await me(request)).plan).toBe("pro");
        await stripe.dispose();
    });

    test("API-BILLING-04 a trial starts once per account", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        const first = await request.post(BILLING_ROUTES.trial);
        expect(first.status()).toBe(201);
        expect((await me(request)).trialEndsAt).not.toBeNull();

        const second = await request.post(BILLING_ROUTES.trial);
        expect(second.status()).toBe(409);
    });
});
