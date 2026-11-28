import { SHELL } from "../../src/contract/testids";
import { URLS } from "../../urls";
import { expect, pending, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-REACHABLE.

test.describe("X-REACHABLE Site and app both answer", () => {
    pending("X-REACHABLE");

    test("X-REACHABLE-01 the site and the app both answer and render", async ({ page }) => {
        await page.goto(URLS.site);
        await expect(page).toHaveTitle(/Cellwise/);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.goto(URLS.web);
        await expect(page).toHaveTitle(/Cellwise/);
        await expect(tid(page, SHELL.topbar)).toBeVisible();
    });
});
