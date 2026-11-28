import type { Page } from "@playwright/test";
import { ATTR, BADGES, BILLING, PLAYER, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    BILLING_ROUTES,
    complete,
    confirmPayment,
    daysAfter,
    expect,
    expectPlanChip,
    FIXED_NOW,
    IDS,
    item,
    me,
    moveClocks,
    openUpgrade,
    pay,
    SheetGrid,
    signIn,
    surface,
    test,
    tid,
    toCheckout,
    forgetAccount,
    setServerTime,
    signInForm,
    signUpInForm,
    testEmail,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, BILL-TRIAL. Runs with the Stripe stand-in. The trial starts on
// the fixed clock; the API's clock moves with it through the test-time header.

/** Signed out on a unit page: a locked exercise, then Try Pro, which goes to sign-in. */
async function tryProSignedOut(page: Page): Promise<void> {
    await page.goto(APP_ROUTES.unit(IDS.unit));
    await item(page, BILLING.lock, ATTR.exercise, IDS.pro).click();
    const dialog = tid(page, BILLING.upgradeDialog);
    await tid(dialog, BILLING.startTrial).click();
    await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.signIn}(\\?.*)?$`));
}

surface("BILL-TRIAL", () => {
    test("BILL-TRIAL-01 starting the trial shows 14 days left and opens Pro", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free", trialUsed: false });
        await page.goto(APP_ROUTES.library);
        const dialog = await openUpgrade(page);
        const start = tid(dialog, BILLING.startTrial);
        await expect(start).toHaveText(/Try Pro free for 14 days/);
        await start.click();

        await expect(tid(page, SHELL.trialBanner)).toContainText("14 days left");
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, SETTINGS.plan)).toContainText("14 days left");
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await new SheetGrid(tid(page, PLAYER.stage)).ready();
        await expect(tid(page, PLAYER.upgrade)).toHaveCount(0);
    });

    test("BILL-TRIAL-02 thirteen days in, one day is left", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        expect((await page.request.post(BILLING_ROUTES.trial)).status()).toBe(201);
        await moveClocks(page, daysAfter(FIXED_NOW, 13));
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.trialBanner)).toContainText("1 day left");
        await expect(tid(page, BILLING.trialDaysLeft)).toHaveText(/^\s*1 day left\s*$/);
    });

    test("BILL-TRIAL-03 a trial that ends unpaid goes back to Free and keeps badges", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "free" });
        expect((await page.request.post(BILLING_ROUTES.trial)).status()).toBe(201);
        expect((await complete(page.request, IDS.pro)).status()).toBe(201);

        await moveClocks(page, daysAfter(FIXED_NOW, 15));
        await page.goto(APP_ROUTES.library);
        await expectPlanChip(page, "Free");
        await expect(tid(page, SHELL.trialBanner)).toHaveCount(0);
        expect((await me(page.request)).plan).toBe("free");

        await page.goto(APP_ROUTES.badges);
        await expect(item(page, BADGES.wallItem, ATTR.exercise, IDS.pro)).toHaveAttribute(
            ATTR.state,
            "earned",
        );
        await page.goto(APP_ROUTES.exercise(IDS.proSecond));
        await expect(tid(page, PLAYER.readOnly)).toBeVisible();
    });

    test("BILL-TRIAL-04 a second trial isn't offered", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free", trialUsed: true });
        await page.goto(APP_ROUTES.library);
        const dialog = await openUpgrade(page);
        await expect(tid(dialog, BILLING.checkout)).toBeVisible();
        await expect(tid(dialog, BILLING.startTrial)).toHaveCount(0);
        expect((await page.request.post(BILLING_ROUTES.trial)).status()).toBe(409);
    });

    test("BILL-TRIAL-05 upgrading during the trial starts Pro and drops the banner", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { plan: "free" });
        expect((await page.request.post(BILLING_ROUTES.trial)).status()).toBe(201);
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.trialBanner)).toBeVisible();

        await toCheckout(page, await openUpgrade(page));
        await pay(page);
        await confirmPayment(page, user);
        await expectPlanChip(page, "Pro");
        await expect(tid(page, SHELL.trialBanner)).toHaveCount(0);
        expect((await me(page.request)).plan).toBe("pro");
    });

    test("BILL-TRIAL-06 signed out, Try Pro signs in first and then starts the trial", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        await setServerTime(page, FIXED_NOW);
        await tryProSignedOut(page);
        await signUpInForm(page, email);
        await expect(tid(page, SHELL.trialBanner)).toContainText("14 days left");
        expect((await me(page.request)).plan).toBe("trial");
    });

    test("BILL-TRIAL-07 signed out, Try Pro through Google lands with the trial started", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        await setServerTime(page, FIXED_NOW);
        await tryProSignedOut(page);
        await signInForm(page).google.click();
        await page.getByLabel("Email").fill(email);
        await page.getByLabel("Name").fill("Grace Hopper");
        await page.getByRole("button", { name: "Approve" }).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.billing}(\\?.*)?$`));
        await expect(tid(page, SHELL.trialBanner)).toContainText("14 days left");
        expect((await me(page.request)).plan).toBe("trial");
    });

    test("BILL-TRIAL-08 Try Pro, then leaving sign-in, starts nothing later", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        await setServerTime(page, FIXED_NOW);
        await tryProSignedOut(page);
        await page.goto(APP_ROUTES.library);
        await page.goto(APP_ROUTES.signIn);
        await signUpInForm(page, email);
        await expect(page).toHaveURL(/\/$/);
        expect((await me(page.request)).plan).toBe("free");
        await expect(tid(page, SHELL.trialBanner)).toHaveCount(0);
    });
});
