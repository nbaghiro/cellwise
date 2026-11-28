import {
    API_ROUTES,
    checkoutCompleted,
    customerOf,
    daysAfter,
    expect,
    FIXED_NOW,
    foreignEvent,
    json,
    me,
    postWebhook,
    signInAs,
    stripeSignature,
    subscriptionUpdated,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";
import type { Me } from "../../src/support";
import type { APIRequestContext } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, BILL-WEBHOOK. Event ids are built from the account id, which a
// reset changes, so reruns never collide with the API's record of events already handled.

async function planAt(request: APIRequestContext, at: Date): Promise<Me["plan"]> {
    const res = await request.get(API_ROUTES.me, {
        headers: { [TEST_HEADERS.now]: at.toISOString() },
    });
    expect(res.status()).toBe(200);
    return (await json<Me>(res)).plan;
}

surface("BILL-WEBHOOK", () => {
    test("BILL-WEBHOOK-01 a signed checkout.session.completed makes the plan Pro", async ({
        request,
    }) => {
        const user = await signInAs(request, testEmail(test.info()));
        const res = await postWebhook(request, checkoutCompleted(`evt_${user.id}_1`, user));
        expect(res.status()).toBe(200);
        expect((await me(request)).plan).toBe("pro");
    });

    test("BILL-WEBHOOK-02 a bad signature answers 400 and changes nothing", async ({ request }) => {
        const user = await signInAs(request, testEmail(test.info()));
        const event = checkoutCompleted(`evt_${user.id}_1`, user);
        const forged = stripeSignature(JSON.stringify(event), FIXED_NOW, "whsec_not_ours");
        const res = await postWebhook(request, event, { signature: forged });
        expect(res.status()).toBe(400);
        expect((await me(request)).plan).toBe("free");
    });

    test("BILL-WEBHOOK-03 the same event twice is handled once", async ({ request }) => {
        const user = await signInAs(request, testEmail(test.info()));
        const paid = checkoutCompleted(`evt_${user.id}_paid`, user);
        expect((await postWebhook(request, paid)).status()).toBe(200);
        expect((await me(request)).plan).toBe("pro");

        // The subscription ends; then Stripe retries the first event.
        const ended = subscriptionUpdated(
            `evt_${user.id}_ended`,
            user,
            "canceled",
            FIXED_NOW,
            daysAfter(FIXED_NOW, 1),
        );
        const later = daysAfter(FIXED_NOW, 1);
        expect((await postWebhook(request, ended, { at: later })).status()).toBe(200);
        expect(await planAt(request, later)).toBe("free");

        expect((await postWebhook(request, paid, { at: later })).status()).toBe(200);
        expect(await planAt(request, later)).toBe("free");
    });

    test("BILL-WEBHOOK-04 past due keeps Pro; a cancel ends it at the period end", async ({
        request,
    }) => {
        const user = await signInAs(request, testEmail(test.info()));
        const periodEnd = daysAfter(FIXED_NOW, 30);
        expect(
            (await postWebhook(request, checkoutCompleted(`evt_${user.id}_paid`, user))).status(),
        ).toBe(200);

        const dueAt = daysAfter(FIXED_NOW, 2);
        const due = subscriptionUpdated(`evt_${user.id}_due`, user, "past_due", periodEnd, dueAt);
        expect((await postWebhook(request, due, { at: dueAt })).status()).toBe(200);
        expect(await planAt(request, dueAt)).toBe("pro");

        // Cancelling in the portal keeps the subscription active until the period ends.
        const cancelAt = daysAfter(FIXED_NOW, 5);
        const canceling = subscriptionUpdated(
            `evt_${user.id}_canceling`,
            user,
            "active",
            periodEnd,
            cancelAt,
            true,
        );
        expect((await postWebhook(request, canceling, { at: cancelAt })).status()).toBe(200);
        expect(await planAt(request, cancelAt)).toBe("pro");
        expect(await planAt(request, daysAfter(periodEnd, -0.01))).toBe("pro");

        // At the period end Stripe deletes the subscription.
        const endAt = daysAfter(periodEnd, 0.01);
        const ended = subscriptionUpdated(
            `evt_${user.id}_ended`,
            user,
            "canceled",
            periodEnd,
            endAt,
        );
        expect((await postWebhook(request, ended, { at: endAt })).status()).toBe(200);
        expect(await planAt(request, endAt)).toBe("free");
    });

    test("BILL-WEBHOOK-05 an event for another product is acknowledged and ignored", async ({
        request,
    }) => {
        const user = await signInAs(request, testEmail(test.info()));
        // Same customer id as ours, but no cellwise_ metadata: it belongs to another product.
        const res = await postWebhook(
            request,
            foreignEvent(`evt_${user.id}_other`, customerOf(user)),
        );
        expect(res.status()).toBe(200);
        expect((await me(request)).plan).toBe("free");
    });

    test("BILL-WEBHOOK-06 the latest subscription state wins when events arrive out of order", async ({
        request,
    }) => {
        const user = await signInAs(request, testEmail(test.info()));
        expect(
            (await postWebhook(request, checkoutCompleted(`evt_${user.id}_paid`, user))).status(),
        ).toBe(200);
        const now = daysAfter(FIXED_NOW, 3);

        // Created on day 2 and delivered first: the subscription is over.
        const ended = subscriptionUpdated(
            `evt_${user.id}_ended`,
            user,
            "canceled",
            daysAfter(FIXED_NOW, 2),
            daysAfter(FIXED_NOW, 2),
        );
        // Created on day 1, delivered late: an older active state that must not win.
        const stale = subscriptionUpdated(
            `evt_${user.id}_stale`,
            user,
            "active",
            daysAfter(FIXED_NOW, 31),
            daysAfter(FIXED_NOW, 1),
        );
        expect((await postWebhook(request, ended, { at: now })).status()).toBe(200);
        expect((await postWebhook(request, stale, { at: now })).status()).toBe(200);
        expect(await planAt(request, now)).toBe("free");
    });
});
