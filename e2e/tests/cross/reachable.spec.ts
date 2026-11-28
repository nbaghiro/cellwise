import { expect, test } from "@playwright/test";
import { URLS } from "../../urls";

test("the site and the app both answer", async ({ page }) => {
    await page.goto(URLS.site);
    await expect(page).toHaveTitle(/Cellwise/);
    await page.goto(URLS.web);
    await expect(page).toHaveTitle(/Cellwise/);
});
