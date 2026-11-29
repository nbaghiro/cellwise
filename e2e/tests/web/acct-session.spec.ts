import type { Page } from "@playwright/test";
import { ATTR, LIBRARY, PLAYER, SHELL } from "../../src/contract/testids";
import {
    accountWithPassword,
    API_ROUTES,
    APP_ROUTES,
    complete,
    fetchBadges,
    blockApi,
    expect,
    expectAuthPage,
    expectBadgeCount,
    IDS,
    item,
    playLockIt,
    railTab,
    seedRaw,
    signIn,
    signInInForm,
    signOutContext,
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
    test.use({ account: null });

    test.describe("another account after an expiry", () => {
        // The completion is refused at the network on purpose, so it waits in this browser.
        test.use({
            allowedErrors: [
                /(net::ERR_(CONNECTION_REFUSED|FAILED)|Could not connect to the server|WebKit encountered an internal error) \S+\/api\/v1\/progress\/completions/,
            ],
        });

        test("ACCT-SESSION-01 another account never gets the first account's waiting finish", async ({
            page,
            playwright,
        }) => {
            const first = await signIn(page, test.info(), { plan: "pro", tag: "a" });
            await page.route(`**${API_ROUTES.completions}`, (route) =>
                route.abort("connectionrefused"),
            );
            await page.goto(APP_ROUTES.exercise(IDS.pro));
            await playLockIt(page);
            await expect.poll(async () => (await outbox(page)).account).toBe(first.id);
            await page.unroute(`**${API_ROUTES.completions}`);
            expect((await page.request.post(TEST_ROUTES.expire)).status()).toBe(200);

            await accountWithPassword(playwright, test.info(), testEmail(test.info(), "b"));
            await page.goto(APP_ROUTES.library);
            await expectAuthPage(page, "sign-in");
            await signInInForm(page, testEmail(test.info(), "b"), password);
            await expect(tid(page, SHELL.screen)).toHaveAttribute("data-screen", "library");
            await expectBadgeCount(page, 0);
            expect((await fetchBadges(page.request)).exercises).toEqual([]);
            await expect.poll(async () => (await outbox(page)).done).toEqual({});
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

    test.describe("a waiting finish the API can't take yet", () => {
        // Every completion answers 500 on purpose, so the waiting finish can't be sent.
        test.use({
            allowedErrors: [/status of 500 \([^)]*\) \S+\/api\/v1\/progress\/completions/],
        });

        test("ACCT-SESSION-04 signing in with a finish waiting shows the account's badges too", async ({
            page,
        }) => {
            const user = await signIn(page, test.info(), { plan: "pro", password });
            expect((await complete(page.request, IDS.firstOfUnit)).status()).toBe(201);
            await signOutContext(page);
            await seedRaw(
                page,
                STORAGE.outbox,
                JSON.stringify({
                    version: 1,
                    account: user.id,
                    started: {},
                    done: { [IDS.pro]: { finishedAt: "2026-11-20T10:00:00.000Z" } },
                }),
            );
            await page.route(`**${API_ROUTES.completions}`, (route) =>
                route.fulfill({ status: 500, json: { error: "internal" } }),
            );

            await page.goto(APP_ROUTES.signIn);
            await signInInForm(page, testEmail(test.info()), password);
            await expect(tid(page, SHELL.screen)).toHaveAttribute("data-screen", "library");
            await expectBadgeCount(page, 2);
            await expect(tid(page, SHELL.syncStatus)).toContainText(/retry/i);
            expect((await fetchBadges(page.request)).exercises.map((b) => b.id)).toEqual([
                IDS.firstOfUnit,
            ]);
            expect((await outbox(page)).done).toHaveProperty([IDS.pro]);
        });
    });
});
