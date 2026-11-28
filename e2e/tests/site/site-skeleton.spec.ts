import { SITE } from "../../src/contract/testids";
import { expect, pending, SITE_ROUTES, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-SKELETON. Also runs in site-build.

test.describe("SITE-SKELETON Home page skeleton with the brand", () => {
    pending("SITE-SKELETON");

    test("SITE-SKELETON-01 the home page loads with the brand", async ({ page }) => {
        await page.goto(SITE_ROUTES.home);
        await expect(page).toHaveTitle(/Cellwise/);
        const brand = tid(tid(page, SITE.nav), SITE.brand);
        await expect(brand).toContainText("Cellwise");
        await expect(brand.locator("svg")).toBeVisible();
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    });

    test("SITE-SKELETON-02 fonts are self-hosted and load", async ({ page, baseURL }) => {
        const requests: string[] = [];
        const fonts: { url: string; status: number }[] = [];
        page.on("request", (req) => requests.push(req.url()));
        page.on("response", (res) => {
            if (res.request().resourceType() === "font")
                fonts.push({ url: res.url(), status: res.status() });
        });
        await page.goto(SITE_ROUTES.home);
        const loaded = await page.evaluate(async () => {
            await document.fonts.ready;
            const specs = ["16px Manrope", '12px "Roboto Mono"'];
            return Promise.all(specs.map(async (spec) => (await document.fonts.load(spec)).length));
        });
        expect(
            loaded.every((count) => count > 0),
            "faces loaded",
        ).toBe(true);
        await expect.poll(() => fonts.length).toBeGreaterThan(0);
        expect(requests.filter((url) => /fonts\.(googleapis|gstatic)\.com/.test(url))).toEqual([]);
        const origin = new URL(baseURL ?? page.url()).origin;
        for (const font of fonts) {
            expect(font.status, font.url).toBe(200);
            expect(new URL(font.url).origin, font.url).toBe(origin);
        }
    });

    test("SITE-SKELETON-03 the Treasury tokens apply", async ({ page }) => {
        await page.goto(SITE_ROUTES.home);
        const tokens = await page.evaluate(() => ({
            primary: getComputedStyle(document.documentElement).getPropertyValue("--primary"),
            background: getComputedStyle(document.body).backgroundColor,
        }));
        expect(tokens.primary.trim().toLowerCase()).toBe("#1f4d3a");
        expect(tokens.background).toBe("rgb(245, 247, 241)");
    });
});
