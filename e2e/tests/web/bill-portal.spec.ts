import { BILLING, SETTINGS } from "../../src/contract/testids";
import { APP_ROUTES, expect, FIXED_NOW, surface, test, tid } from "../../src/support";
import {
    customerOf,
    daysAfter,
    postWebhook,
    stripeRecord,
    subscriptionUpdated,
} from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";
import { expectPlanChip } from "./bill-helpers";

// Ids from .docs/e2e-surfaces.md, BILL-PORTAL. Runs with the Stripe stand-in.

surface("BILL-PORTAL", () => {
    test("BILL-PORTAL-01 Manage billing opens this customer's portal and returns", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { plan: "pro", customer: true });
        await page.goto(APP_ROUTES.profile);
        await tid(page, SETTINGS.manageBilling).click();
        await expect(page.getByRole("button", { name: "Return to Cellwise" })).toBeVisible();

        const record = await stripeRecord(page.request, { customer: customerOf(user) });
        const portal = record.portals.at(-1);
        expect(portal?.customer).toBe(customerOf(user));
        expect(page.url()).toBe(portal?.url);
        expect(new URL(portal?.returnUrl ?? "").pathname).toBe(APP_ROUTES.billing);

        await page.getByRole("button", { name: "Return to Cellwise" }).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.billing}(\\?.*)?$`));
        await expect(tid(page, BILLING.status)).toContainText(/Pro/);
    });

    test("BILL-PORTAL-02 without a customer, Manage billing isn't shown", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, SETTINGS.plan)).toContainText(/Free/);
        await expect(tid(page, SETTINGS.manageBilling)).toHaveCount(0);
        await page.goto(APP_ROUTES.billing);
        await expect(tid(page, BILLING.status)).toContainText(/Free/);
        await expect(tid(page, BILLING.portal)).toHaveCount(0);
    });

    test("BILL-PORTAL-03 cancelling in the portal keeps Pro until the period end", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { plan: "pro", customer: true });
        // 20 days after the fixed clock: Thursday 10 December 2026.
        const periodEnd = daysAfter(FIXED_NOW, 20);
        const event = subscriptionUpdated(
            `evt_${user.id}_cancel`,
            user,
            "active",
            periodEnd,
            FIXED_NOW,
            true,
        );
        expect((await postWebhook(page.request, event)).status()).toBe(200);

        await page.goto(APP_ROUTES.billing);
        const status = tid(page, BILLING.status);
        await expect(status).toContainText(/Pro/);
        await expect(status).toContainText("10 December 2026");
        await expectPlanChip(page, "Pro");
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, SETTINGS.plan)).toContainText("10 December 2026");
    });
});
