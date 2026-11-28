import { expect, pending, SITE_ROUTES, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-SKELETON.

test.describe("SITE-SKELETON Home page skeleton with the brand", () => {
    pending("SITE-SKELETON");

    test("SITE-SKELETON-01 the home page loads with the brand", async ({ page }) => {
        await page.goto(SITE_ROUTES.home);
        await expect(page).toHaveTitle(/Cellwise/);
        const h1 = page.getByRole("heading", { level: 1 });
        await expect(h1).toContainText("Cellwise");
        await expect(h1.locator("svg")).toBeVisible();
    });

    test("SITE-SKELETON-02 fonts are self-hosted", async ({ page }) => {
        const external: string[] = [];
        page.on("request", (req) => {
            if (/fonts\.(googleapis|gstatic)\.com/.test(req.url())) external.push(req.url());
        });
        await page.goto(SITE_ROUTES.home, { waitUntil: "networkidle" });
        const families = await page.evaluate(() =>
            [...document.fonts].map((font) => font.family.replace(/"/g, "")),
        );
        expect(external).toEqual([]);
        expect(families).toContain("Manrope");
    });
});
