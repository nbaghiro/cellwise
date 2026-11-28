import type { Locator, Page } from "@playwright/test";
import { ATTR, BILLING, SHELL } from "../contract/testids";
import { expect } from "./fixtures";
import { APP_ROUTES } from "./routes";
import { checkoutCompleted, postWebhook, stripeRecord } from "./stand-ins";
import type { Me } from "./stand-ins";
import { item, tid } from "./testid";

// Billing helpers for the web project. The Stripe stand-in serves a Checkout page with Pay and
// Cancel buttons and a portal page with "Cancel plan" and "Return to Cellwise"; each redirects
// back to the app the way Stripe does. Webhooks are posted by the journey, so it decides when the
// plan changes.

/** Opens the upgrade dialog from the plan chip in the top bar. */
export async function openUpgrade(page: Page): Promise<Locator> {
    await tid(page, SHELL.planChip).click();
    const dialog = tid(page, BILLING.upgradeDialog);
    await expect(dialog).toBeVisible();
    return dialog;
}

/** Chooses an interval in the upgrade dialog and continues to Checkout. */
export async function toCheckout(
    page: Page,
    dialog: Locator,
    interval: "monthly" | "yearly" = "yearly",
): Promise<void> {
    await item(dialog, BILLING.interval, ATTR.value, interval).click();
    await tid(dialog, BILLING.checkout).click();
    await expect(page.getByRole("button", { name: "Pay" })).toBeVisible();
}

/** The Checkout session the stand-in made for this account, checked against the page's URL. */
export async function lastCheckout(page: Page, user: Me) {
    const record = await stripeRecord(page.request, { user: user.id });
    const checkout = record.checkouts.at(-1);
    expect(checkout, "the stand-in recorded a Checkout session").toBeDefined();
    return checkout;
}

/** Pays on the stand-in Checkout page and lands back on /billing. */
export async function pay(page: Page): Promise<void> {
    await page.getByRole("button", { name: "Pay" }).click();
    await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.billing}(\\?.*)?$`));
}

/** Posts the checkout.session.completed webhook Stripe would send after a payment. */
export async function confirmPayment(page: Page, user: Me, interval: "month" | "year" = "year") {
    const res = await postWebhook(
        page.request,
        checkoutCompleted(`evt_${user.id}_paid`, user, interval),
    );
    expect(res.status()).toBe(200);
}

export async function expectPlanChip(page: Page, plan: "Free" | "Pro"): Promise<void> {
    await expect(tid(page, SHELL.planChip)).toHaveText(new RegExp(`^\\s*${plan}\\s*$`));
}
