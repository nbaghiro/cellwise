import { SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    emptyProgress,
    expect,
    railTab,
    surface,
    test,
    tid,
} from "../../src/support";
import { complete, IDS } from "../api/api-stand-ins";
import { expectBadgeCount, openAccountMenu, signIn, signOutFromMenu } from "./acct-helpers";

// Ids from .docs/e2e-surfaces.md, ACCT-SIGNOUT.

surface("ACCT-SIGNOUT", () => {
    test("ACCT-SIGNOUT-01 signing out shows the library with browser progress", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await signIn(page, test.info());
        expect((await complete(page.request, IDS.starterExercise)).status()).toBe(201);
        expect((await complete(page.request, IDS.firstOfUnit)).status()).toBe(201);
        await page.goto(APP_ROUTES.badges);
        await expectBadgeCount(page, 2);

        await signOutFromMenu(page);
        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.screen)).toHaveAttribute("data-screen", "library");
        await expectBadgeCount(page, 0);
        const menu = await openAccountMenu(page);
        await expect(tid(menu, SHELL.menuSignIn)).toBeVisible();
    });

    test("ACCT-SIGNOUT-02 after signing out the API answers 401", async ({ page }) => {
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(200);
        await signOutFromMenu(page);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });

    test("ACCT-SIGNOUT-03 the other tab shows signed out on its next request", async ({
        page,
        context,
    }) => {
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        const other = await context.newPage();
        await other.goto(APP_ROUTES.library);
        await expect(tid(other, SHELL.accountButton)).toContainText("AL");

        await signOutFromMenu(page);
        await railTab(other, "badges").click();
        await expect(tid(other, SHELL.accountButton)).not.toContainText("AL");
        const menu = await openAccountMenu(other);
        await expect(tid(menu, SHELL.menuSignIn)).toBeVisible();
        await expect(tid(menu, SHELL.menuSignOut)).toHaveCount(0);
    });
});
