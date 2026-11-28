import { NOTFOUND, SHELL } from "../../src/contract/testids";
import { APP_ROUTES, expect, expectNoAxeViolations, pending, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, A11Y-SHELL.

test.describe("A11Y-SHELL axe on the shell and the not-found screen", () => {
    pending("A11Y-SHELL");

    test("A11Y-SHELL-01 the shell with the menu closed has no violations", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.topbar)).toBeVisible();
        await expectNoAxeViolations(page);
    });

    test("A11Y-SHELL-02 the open account menu has no violations", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        await expect(tid(page, SHELL.accountMenu)).toBeVisible();
        await expectNoAxeViolations(page);
    });

    test("A11Y-SHELL-03 the not-found screen has no violations", async ({ page }) => {
        await page.goto("/nothing-here");
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
        await expectNoAxeViolations(page);
    });
});
