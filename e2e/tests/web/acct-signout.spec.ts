import { AUTH, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    expect,
    expectAuthPage,
    expectOnSite,
    railTab,
    signIn,
    signOutFromMenu,
    STORAGE,
    stubSite,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-SIGNOUT. Signing out ends the session and goes to the
// marketing site, which these journeys answer with a stub.

surface("ACCT-SIGNOUT", () => {
    test.use({ account: null });

    test("ACCT-SIGNOUT-01 signing out from settings goes to the marketing site", async ({
        page,
    }) => {
        await stubSite(page);
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.profile);
        await tid(page, SETTINGS.signOut).click();
        await expectOnSite(page);
        await page.goto(APP_ROUTES.library);
        await expectAuthPage(page, "sign-in");
    });

    test("ACCT-SIGNOUT-02 after signing out the API answers 401", async ({ page }) => {
        await stubSite(page);
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(200);
        await signOutFromMenu(page);
        await expectOnSite(page);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });

    test("ACCT-SIGNOUT-03 the other tab asks to sign in again on its next move", async ({
        page,
        context,
    }) => {
        await stubSite(page);
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        const other = await context.newPage();
        await other.goto(APP_ROUTES.library);
        await expect(tid(other, SHELL.accountButton)).toContainText("AL");

        await signOutFromMenu(page);
        await railTab(other, "badges").click();
        const lapse = tid(other, AUTH.lapse);
        await expect(lapse).toBeVisible();
        // The tab still sends a cookie that signs nobody in, which the API reports as expired.
        await expect(lapse.getByRole("heading")).toHaveText(
            /^(Your session ended|You were signed out)$/,
        );
        await tid(lapse, AUTH.otherWays).click();
        await expectAuthPage(other, "sign-in");
        expect(new URL(other.url()).searchParams.get("return")).toBe(APP_ROUTES.badges);
    });

    test("ACCT-SIGNOUT-04 signing out leaves nothing of the account in browser storage", async ({
        page,
    }) => {
        const user = await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");
        await stubSite(page);
        // What an earlier session could have left: a waiting open, a run best and drill history.
        await page.evaluate(
            ({ keys, id }) => {
                const at = "2026-11-20T10:00:00.000Z";
                localStorage.setItem(
                    keys.outbox,
                    JSON.stringify({ version: 1, account: id, started: {}, done: {} }),
                );
                localStorage.setItem(keys.runs, JSON.stringify({ version: 1, best: { x: 42 } }));
                localStorage.setItem(
                    keys.drill,
                    JSON.stringify({ version: 1, keys: { k: { seen: 1, missed: 0, lastAt: at } } }),
                );
            },
            { keys: STORAGE, id: user.id },
        );
        await signOutFromMenu(page);
        await expectOnSite(page);
        await page.goto(APP_ROUTES.signIn);
        const stored = await page.evaluate(
            (keys) => [keys.outbox, keys.runs, keys.drill].map((k) => localStorage.getItem(k)),
            STORAGE,
        );
        const [outbox = null, runs = null, drill = null] = stored;
        const owner = outbox === null ? null : (JSON.parse(outbox) as { account: unknown }).account;
        expect(owner).toBeNull();
        expect(runs).toBeNull();
        expect(drill).toBeNull();
    });
});
