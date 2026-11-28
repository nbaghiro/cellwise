import type { Page } from "@playwright/test";
import { ACCOUNT, ATTR, LIBRARY, PLAYER, SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    complete,
    fetchBadges,
    blockApi,
    expect,
    expectBadgeCount,
    IDS,
    item,
    localProgress,
    playLockIt,
    railTab,
    signIn,
    signInInForm,
    STORAGE,
    surface,
    test,
    TEST_ROUTES,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-SESSION. Lock it with $ is Pro, so the account is on Pro.

const password = "correct horse 9";

/** What waits in this browser for an account, by the storage contract. */
async function outbox(page: Page): Promise<{ account: string; done: Record<string, unknown> }> {
    const raw = await page.evaluate((key) => localStorage.getItem(key), STORAGE.outbox);
    return raw === null
        ? { account: "", done: {} }
        : (JSON.parse(raw) as { account: string; done: Record<string, unknown> });
}

surface("ACCT-SESSION", () => {
    test.describe("an expired session", () => {
        // The completion after the session ends is refused with a 401 on purpose.
        test.use({
            allowedErrors: [/status of 401 \([^)]*\) \S+\/api\/v1\/progress\/completions/],
        });

        test("ACCT-SESSION-01 an expired session keeps the completion and syncs after sign-in", async ({
            page,
        }) => {
            const user = await signIn(page, test.info(), { plan: "pro", password });
            // The body arrives while signed in; the session ends mid-exercise.
            await page.goto(APP_ROUTES.exercise(IDS.pro));
            await expect(tid(page, PLAYER.stage)).toBeVisible();
            expect((await page.request.post(TEST_ROUTES.expire)).status()).toBe(200);

            await playLockIt(page);
            const prompt = tid(page, SHELL.toast);
            await expect(prompt).toContainText(/sign in again/i);
            await expect
                .poll(async () => await outbox(page))
                .toMatchObject({
                    account: user.id,
                    done: { [IDS.pro]: expect.anything() as unknown },
                });
            expect(Object.keys((await localProgress(page))?.done ?? {})).toEqual([]);

            await prompt.getByRole("link", { name: /Sign in/ }).click();
            await signInInForm(page, testEmail(test.info()), password);
            // The form leaves once the session is back, so the request below carries its cookie.
            await expect(tid(page, ACCOUNT.signIn)).toHaveCount(0);
            await expect
                .poll(async () => (await fetchBadges(page.request)).exercises.map((b) => b.id))
                .toEqual([IDS.pro]);
            await expectBadgeCount(page, 1);
        });
    });

    test.describe("offline", () => {
        test.use({
            allowedErrors: [
                /net::ERR_INTERNET_DISCONNECTED|Could not connect to the server|WebKit encountered an internal error/,
            ],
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
    });

    test.describe("with the API down", () => {
        test.use({
            allowedErrors: [
                /net::ERR_CONNECTION_REFUSED|net::ERR_FAILED|Could not connect to the server/,
            ],
        });

        test("ACCT-SESSION-03 with the API down, the app runs on what it has and will retry", async ({
            page,
        }) => {
            await signIn(page, test.info(), { plan: "pro" });
            expect((await complete(page.request, IDS.firstOfUnit)).status()).toBe(201);
            const start = await page.request.post(API_ROUTES.starts, {
                data: { exerciseId: IDS.pro },
            });
            expect(start.status()).toBe(201);
            await page.goto(APP_ROUTES.library);
            const cont = tid(page, LIBRARY.continueCard);
            await expect(cont.getByRole("heading")).toHaveText("Continue");
            await expectBadgeCount(page, 1);
            await expect(tid(page, SHELL.planChip)).toContainText("Pro");

            await blockApi(page);
            await railTab(page, "badges").click();
            await railTab(page, "library").click();
            await expect(tid(page, SHELL.syncStatus)).toContainText(/retry/i);
            await expectBadgeCount(page, 1);
            await expect(item(cont, LIBRARY.continueItem, ATTR.exercise, IDS.pro)).toBeVisible();
            await expect(tid(page, SHELL.planChip)).toContainText("Pro");
        });
    });
});
