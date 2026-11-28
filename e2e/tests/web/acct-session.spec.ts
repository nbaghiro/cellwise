import { ACCOUNT, LIBRARY, PLAYER, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    fetchBadges,
    blockApi,
    expect,
    expectBadgeCount,
    finishLockIt,
    IDS,
    localProgress,
    playLockIt,
    railTab,
    signIn,
    signInInForm,
    surface,
    test,
    TEST_ROUTES,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-SESSION. Lock it with $ is Pro, so the account is on Pro.

const password = "correct horse 9";

surface("ACCT-SESSION", () => {
    // These journeys end the session, go offline or block the API on purpose.
    test.use({
        allowedErrors: [
            /status of 401 \([^)]*\) \S+\/api\/v1\/|net::ERR_(INTERNET_DISCONNECTED|CONNECTION_REFUSED|FAILED)|WebKit encountered an internal error|Could not connect to the server/,
        ],
    });
    test("ACCT-SESSION-01 an expired session keeps the completion and syncs after sign-in", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "pro", password });
        await page.goto(APP_ROUTES.library);
        expect((await page.request.post(TEST_ROUTES.expire)).status()).toBe(200);

        await finishLockIt(page);
        await expectBadgeCount(page, 1);
        await expect
            .poll(async () => Object.keys((await localProgress(page))?.done ?? {}))
            .toEqual([IDS.pro]);
        const prompt = tid(page, SHELL.toast);
        await expect(prompt).toContainText(/sign in again/i);

        await prompt.getByRole("link", { name: /Sign in/ }).click();
        await signInInForm(page, testEmail(test.info()), password);
        // The form leaves once the session is back, so the request below carries its cookie.
        await expect(tid(page, ACCOUNT.signIn)).toHaveCount(0);
        await expect
            .poll(async () => (await fetchBadges(page.request)).exercises.map((b) => b.id))
            .toEqual([IDS.pro]);
    });

    test("ACCT-SESSION-02 offline, the badge shows at once and syncs when back online", async ({
        page,
        context,
    }) => {
        await signIn(page, test.info(), { plan: "pro" });
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await expect(tid(page, PLAYER.stage)).toBeVisible();

        await context.setOffline(true);
        await playLockIt(page);
        await expectBadgeCount(page, 1);
        expect((await fetchBadges(page.request)).exercises).toEqual([]);

        await context.setOffline(false);
        await expect
            .poll(async () => (await fetchBadges(page.request)).exercises.map((b) => b.id))
            .toEqual([IDS.pro]);
    });

    test("ACCT-SESSION-03 with the API down, the app runs on cached data and will retry", async ({
        page,
    }) => {
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        const units = tid(page, LIBRARY.unitCard);
        await expect(units.first()).toBeVisible();
        const count = await units.count();

        await blockApi(page);
        await railTab(page, "badges").click();
        await railTab(page, "library").click();
        await expect(units).toHaveCount(count);
        await expect(tid(page, SHELL.syncStatus)).toContainText(/retry/i);
    });
});
