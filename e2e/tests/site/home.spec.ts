import { expect, test } from "@playwright/test";

test("the home page loads with the brand", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Cellwise/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Cellwise");
});
