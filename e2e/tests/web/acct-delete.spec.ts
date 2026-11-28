import type { Page } from "@playwright/test";
import { SETTINGS, SHELL } from "../../src/contract/testids";
import { API_ROUTES, APP_ROUTES, expect, pending, surface, test, tid } from "../../src/support";
import {
    complete,
    customerOf,
    freshContext,
    IDS,
    progress,
    signInAs,
    stripeRecord,
    subscriptionOf,
    testEmail,
} from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";

// Ids from .docs/e2e-surfaces.md, ACCT-DELETE.

async function openDelete(page: Page) {
    await page.goto(APP_ROUTES.profile);
    await tid(page, SETTINGS.deleteAccount).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    return dialog;
}

/** Types the phrase the dialog asks for (shown in its code element) and confirms. */
async function confirmDelete(page: Page) {
    const dialog = page.getByRole("dialog");
    const phrase = (await dialog.locator("code").first().innerText()).trim();
    expect(phrase).not.toBe("");
    const confirm = dialog.getByRole("button", { name: /Delete account/ });
    await expect(confirm).toBeDisabled();
    await tid(dialog, SETTINGS.deleteConfirm).fill(phrase);
    await confirm.click();
}

surface("ACCT-DELETE", () => {
    test("ACCT-DELETE-01 cancelling the confirm changes nothing", async ({ page }) => {
        const user = await signIn(page, test.info());
        expect((await complete(page.request, IDS.firstOfUnit)).status()).toBe(201);
        const dialog = await openDelete(page);
        await dialog.getByRole("button", { name: "Cancel" }).click();
        await expect(dialog).toBeHidden();
        await expect(tid(page, SETTINGS.deleteAccount)).toBeFocused();

        const res = await page.request.get(API_ROUTES.me);
        expect(res.status()).toBe(200);
        expect((await res.json()) as unknown).toMatchObject({ id: user.id });
        expect(Object.keys((await progress(page.request)).done)).toEqual([IDS.firstOfUnit]);
    });

    test("ACCT-DELETE-02 typing the phrase deletes the account and signs out", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        const user = await signIn(page, test.info());
        expect((await complete(page.request, IDS.firstOfUnit)).status()).toBe(201);
        await openDelete(page);
        await confirmDelete(page);

        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.accountButton)).not.toContainText("AL");
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);

        const again = await freshContext(playwright, test.info());
        const fresh = await signInAs(again, email, { reset: false });
        expect(fresh.id).not.toBe(user.id);
        expect(await progress(again)).toEqual({ started: {}, done: {}, completions: [] });
        await again.dispose();
    });

    test("ACCT-DELETE-03 a Pro subscriber's subscription is cancelled first", async ({
        page,
        playwright,
    }) => {
        pending("BILL-WEBHOOK");
        const user = await signIn(page, test.info(), { plan: "pro", customer: true });
        await openDelete(page);
        await confirmDelete(page);
        await expect(page).toHaveURL(/\/$/);

        const stripe = await freshContext(playwright, test.info());
        const record = await stripeRecord(stripe, { customer: customerOf(user) });
        expect(record.cancellations.map((c) => c.subscription)).toEqual([subscriptionOf(user)]);
        await stripe.dispose();
    });
});
