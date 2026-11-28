import { ATTR, BILLING, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";
import { IDS, me, testEmail } from "../api/api-stand-ins";
import { forgetAccount, signIn, signUpInForm } from "./acct-helpers";
import {
    confirmPayment,
    expectPlanChip,
    lastCheckout,
    openUpgrade,
    pay,
    toCheckout,
} from "./bill-helpers";

// Ids from .docs/e2e-surfaces.md, BILL-CHECKOUT. Runs with the Stripe stand-in. Pro is $9 a month
// billed yearly ($108) or $12 monthly.

surface("BILL-CHECKOUT", () => {
    test("BILL-CHECKOUT-01 yearly Upgrade goes to Checkout with the yearly price", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.library);
        const dialog = await openUpgrade(page);
        await toCheckout(page, dialog, "yearly");

        const checkout = await lastCheckout(page, user);
        expect(page.url()).toBe(checkout?.url);
        expect(checkout?.mode).toBe("subscription");
        expect(checkout?.price).toEqual({ interval: "year", amount: 10800, currency: "usd" });
        const metadata = checkout?.metadata ?? {};
        expect(Object.keys(metadata).every((key) => key.startsWith("cellwise_"))).toBe(true);
        expect(Object.values(metadata)).toContain(user.id);
    });

    test("BILL-CHECKOUT-02 completing Checkout and the webhook opens Pro", async ({ page }) => {
        const user = await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.library);
        await toCheckout(page, await openUpgrade(page));
        await pay(page);
        await expect(tid(page, BILLING.success)).toBeVisible();

        await confirmPayment(page, user);
        await expectPlanChip(page, "Pro");
        expect((await me(page.request)).plan).toBe("pro");

        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await new SheetGrid(tid(page, PLAYER.stage)).ready();
        await expect(tid(page, PLAYER.upgrade)).toHaveCount(0);
        await expect(tid(page, PLAYER.readOnly)).toHaveCount(0);
    });

    test("BILL-CHECKOUT-03 cancelling Checkout returns to billing, still Free", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.library);
        await toCheckout(page, await openUpgrade(page));
        await page.getByRole("button", { name: "Cancel" }).click();

        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.billing}(\\?.*)?$`));
        await expect(tid(page, BILLING.cancelled)).toBeVisible();
        await expect(tid(page, BILLING.success)).toHaveCount(0);
        await expectPlanChip(page, "Free");
        expect((await me(page.request)).plan).toBe("free");
    });

    test("BILL-CHECKOUT-04 signed out, Upgrade signs in first, then Checkout", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        await page.goto(APP_ROUTES.unit(IDS.unit));
        await item(page, BILLING.lock, ATTR.exercise, IDS.pro).click();
        const dialog = tid(page, BILLING.upgradeDialog);
        await expect(dialog).toBeVisible();
        await tid(dialog, BILLING.checkout).click();

        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.signIn}(\\?.*)?$`));
        await signUpInForm(page, email);
        await expect(page.getByRole("button", { name: "Pay" })).toBeVisible();
        const user = await me(page.request);
        const checkout = await lastCheckout(page, user);
        expect(page.url()).toBe(checkout?.url);
    });

    test("BILL-CHECKOUT-05 on Pro, the upgrade dialog offers Manage billing", async ({ page }) => {
        await signIn(page, test.info(), { plan: "pro", customer: true });
        await page.goto(APP_ROUTES.library);
        const dialog = await openUpgrade(page);
        await expect(dialog).toContainText(/you're on Pro/i);
        await expect(tid(dialog, BILLING.portal)).toHaveText(/Manage billing/);
        await expect(tid(dialog, BILLING.checkout)).toHaveCount(0);
        await expect(tid(dialog, BILLING.startTrial)).toHaveCount(0);
    });

    test("BILL-CHECKOUT-06 back before the webhook, billing shows the payment confirming", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.library);
        await toCheckout(page, await openUpgrade(page));
        await pay(page);

        const status = tid(page, BILLING.status);
        await expect(status).toContainText(/confirming/i);
        await expectPlanChip(page, "Free");

        await confirmPayment(page, user);
        await expect(status).toContainText(/Pro/);
        await expect(status).not.toContainText(/confirming/i);
        await expectPlanChip(page, "Pro");
    });
});
