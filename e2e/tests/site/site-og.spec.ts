import type { APIRequestContext, Page } from "@playwright/test";
import {
    expect,
    openHome,
    pngSize,
    SITE_ROUTES,
    surface,
    test,
    unitSlugs,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-OG.

async function ogImage(page: Page, path: string): Promise<URL> {
    await page.goto(path);
    const content = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(content, `${path} og:image`).toMatch(/^https?:\/\/.+\.png$/);
    return new URL(content ?? "");
}

async function fetchImage(request: APIRequestContext, url: URL): Promise<Buffer> {
    // The og:image URL is absolute on SITE_URL; fetch its path from the site under test.
    const response = await request.get(url.pathname);
    expect(response.status(), url.pathname).toBe(200);
    expect(response.headers()["content-type"], url.pathname).toMatch(/^image\/png/);
    return response.body();
}

surface("SITE-OG", () => {
    test("SITE-OG-01 home and pricing point to a 1200x630 PNG", async ({ page, request }) => {
        for (const path of [SITE_ROUTES.home, SITE_ROUTES.pricing]) {
            const image = await ogImage(page, path);
            await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
                "content",
                "summary_large_image",
            );
            const twitter = await page
                .locator('meta[name="twitter:image"]')
                .getAttribute("content");
            if (twitter) expect(new URL(twitter).pathname).toBe(image.pathname);
            expect(pngSize(await fetchImage(request, image))).toEqual({ width: 1200, height: 630 });
        }
    });

    test("SITE-OG-02 a unit page has its own image", async ({ page, request }) => {
        const home = await ogImage(page, SITE_ROUTES.home);
        const unit = await ogImage(page, SITE_ROUTES.unit("formulas"));
        expect(unit.pathname).not.toBe(home.pathname);
        expect(unit.pathname).toMatch(/^\/og\/.*formulas.*\.png$/);
        await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
            "content",
            /Formulas/,
        );
        expect(pngSize(await fetchImage(request, unit))).toEqual({ width: 1200, height: 630 });
    });

    test("SITE-OG-03 every image answers 200 as a PNG under 300 KB", async ({ page, request }) => {
        await openHome(page);
        const paths = [
            SITE_ROUTES.home,
            SITE_ROUTES.pricing,
            ...(await unitSlugs(page)).map((slug) => SITE_ROUTES.unit(slug)),
        ];
        for (const path of paths) {
            const body = await fetchImage(request, await ogImage(page, path));
            expect(body.byteLength, path).toBeLessThan(300 * 1024);
        }
    });
});
