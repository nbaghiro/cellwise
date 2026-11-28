import { URLS } from "../../urls";
import { expect, pending, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-REACHABLE.

test.describe("X-REACHABLE Site and app both answer", () => {
    pending("X-REACHABLE");

    test("X-REACHABLE-01 the site and the app both answer", async ({ page }) => {
        await page.goto(URLS.site);
        await expect(page).toHaveTitle(/Cellwise/);
        await page.goto(URLS.web);
        await expect(page).toHaveTitle(/Cellwise/);
    });
});
