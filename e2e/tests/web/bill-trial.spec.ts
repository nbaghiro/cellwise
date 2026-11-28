import { ATTR, BADGES, BILLING, PLAYER, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    FIXED_NOW,
    item,
    SheetGrid,
    surface,
    test,
    tid,
} from "../../src/support";
import { BILLING_ROUTES, complete, daysAfter, IDS, me } from "../api/api-stand-ins";
import { moveClocks, signIn } from "./acct-helpers";
import { confirmPayment, expectPlanChip, openUpgrade, pay, toCheckout } from "./bill-helpers";

// Ids from .docs/e2e-surfaces.md, BILL-TRIAL. Runs with the Stripe stand-in. The trial starts on
// the fixed clock; the API's clock moves with it through the test-time header.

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

    test("BILL-TRIAL-06 signed out, Try Pro signs in first", async ({ page }) => {
        await page.goto(APP_ROUTES.unit(IDS.unit));
        await item(page, BILLING.lock, ATTR.exercise, IDS.pro).click();
        const dialog = tid(page, BILLING.upgradeDialog);
        await tid(dialog, BILLING.startTrial).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.signIn}(\\?.*)?$`));
    });
});
