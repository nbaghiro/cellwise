import type { Page } from "@playwright/test";
import { ACCOUNT, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    complete,
    customerOf,
    expect,
    freshContext,
    IDS,
    pending,
    doneOf,
    progress,
    signIn,
    signInAs,
    stripeRecord,
    subscriptionOf,
    surface,
    test,
    testEmail,
    tid,
    expectBadgeCount,
    playById,
    signUpInForm,
} from "../../src/support";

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
        expect(Object.keys(doneOf(await progress(page.request)))).toEqual([IDS.firstOfUnit]);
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
        expect(await progress(again)).toEqual([]);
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

    test.describe("an unsent finish", () => {
        // The completion is refused at the network on purpose, so it waits in this browser.
        test.use({
            allowedErrors: [
                /(net::ERR_(CONNECTION_REFUSED|FAILED)|Could not connect to the server|WebKit encountered an internal error) \S+\/api\/v1\/progress\/completions/,
            ],
        });

        test("ACCT-DELETE-04 signing up again in the same browser starts empty", async ({
            page,
        }) => {
            const email = testEmail(test.info());
            await signIn(page, test.info());
            await page.route(`**${API_ROUTES.completions}`, (route) =>
                route.abort("connectionrefused"),
            );
            await page.goto(APP_ROUTES.exercise(IDS.firstOfUnit));
            await playById(page, IDS.firstOfUnit);
            await page.unroute(`**${API_ROUTES.completions}`);
            await openDelete(page);
            await confirmDelete(page);
            await expect(page).toHaveURL(/\/$/);

            await page.goto(APP_ROUTES.signIn);
            await signUpInForm(page, email);
            await expect(page).toHaveURL(/\/$/);
            await expect(tid(page, SHELL.accountButton)).toBeVisible();
            await expectBadgeCount(page, 0);
            expect(await progress(page.request)).toEqual([]);
            await expect(tid(page, ACCOUNT.mergeNotice)).toHaveCount(0);
        });
    });
});
