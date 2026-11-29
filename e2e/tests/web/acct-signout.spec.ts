import { SETTINGS, SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    expect,
    expectAuthPage,
    expectOnSite,
    railTab,
    signIn,
    signOutFromMenu,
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

    test("ACCT-SIGNOUT-03 the other tab goes to sign-in on its next move", async ({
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
        await expectAuthPage(other, "sign-in");
        expect(new URL(other.url()).searchParams.get("return")).toBe(APP_ROUTES.badges);
    });
});
