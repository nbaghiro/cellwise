import { APP_ROUTES, expect, pending, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-SEO. The journey about the app's pages runs here, where the
// web app is served; the site's own SEO journeys are in tests/site/site-seo.spec.ts.

const APP_PAGES = [
    APP_ROUTES.library,
    APP_ROUTES.badges,
    APP_ROUTES.profile,
    APP_ROUTES.billing,
    APP_ROUTES.exercise("formulas/lock-it-with-dollar"),
    APP_ROUTES.harnessGrid("orders"),
    APP_ROUTES.harnessFormat("guided"),
];

surface("SITE-SEO", () => {
    test("SITE-SEO-04 app screens and harness routes are noindex", async ({ page, request }) => {
        pending("APP-LIBRARY");
        for (const path of APP_PAGES) {
            await page.goto(path);
            await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute(
                "content",
                /noindex/,
            );
            // Crawlers that don't run scripts see it too, in the served HTML or a header.
            const response = await request.get(path);
            const header = response.headers()["x-robots-tag"] ?? "";
            const html = await response.text();
            const served = /<meta name="robots" content="[^"]*noindex/.test(html);
            expect(served || header.includes("noindex"), path).toBe(true);
        }
    });
});
