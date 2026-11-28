import { SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    APP_ORIGIN,
    APP_ROUTES,
    expect,
    isPhone,
    linkUrl,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-404. (build): runs in site-build.

// The browser logs the page's own 404 status as a console error.
test.use({ allowedErrors: [/status of 404 \(Not Found\) \S+\/nothing-here/] });

surface("SITE-404", () => {
    test("SITE-404-01 an unknown page answers 404 with the nav, footer and links", async ({
        page,
        baseURL,
    }) => {
        test.skip(baseURL !== URLS.sitePreview, "The real 404 status is build output");
        const response = await page.goto("/nothing-here");
        expect(response?.status()).toBe(404);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
        await expect(tid(page, SITE.nav)).toBeVisible();
        if (!isPhone(page)) await expect(tid(page, SITE.brand).first()).toBeVisible();
        await expect(tid(page, SITE.footer)).toBeVisible();
        const notFound = tid(page, SITE.notFound);
        await expect(notFound.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(notFound.locator("p").first()).not.toBeEmpty();
        const origin = new URL(page.url()).origin;
        const urls = await Promise.all(
            (await notFound.getByRole("link").all()).map((link) => linkUrl(link)),
        );
        expect(
            urls.some((url) => url.origin === origin && url.pathname === "/"),
            "home",
        ).toBe(true);
        expect(
            urls.some((url) => url.origin === APP_ORIGIN && url.pathname === APP_ROUTES.library),
            "the app",
        ).toBe(true);
    });
});
