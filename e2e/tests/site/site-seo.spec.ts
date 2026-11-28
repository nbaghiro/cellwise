import { URLS } from "../../urls";
import { expect, notWritten, SITE_ROUTES, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-SEO. Runs in the site projects and site-build; the
// journeys tagged (build) skip on the dev server.

surface("SITE-SEO", () => {
    test("SITE-SEO-01 every page has a unique title, description and canonical link", notWritten);

    test("SITE-SEO-02 the sitemap lists site pages on the SITE_URL origin", async ({
        request,
        baseURL,
    }) => {
        test.skip(baseURL !== URLS.sitePreview, "The sitemap is build output");
        const index = await request.get(SITE_ROUTES.sitemap);
        expect(index.status()).toBe(200);
        const sitemaps = [...(await index.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
            (m) => m[1] ?? "",
        );
        expect(sitemaps.length).toBeGreaterThan(0);
        const origin = new URL(URLS.sitePreview).origin;
        for (const sitemap of sitemaps) {
            expect(new URL(sitemap).origin).toBe(origin);
            const pages = await request.get(new URL(sitemap).pathname);
            const urls = [...(await pages.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
                (m) => m[1] ?? "",
            );
            expect(urls).toContain(`${origin}/`);
            expect(urls.filter((url) => new URL(url).origin !== origin)).toEqual([]);
        }
    });

    test("SITE-SEO-03 robots.txt allows the site and points to the sitemap", notWritten);
    test("SITE-SEO-04 app screens and harness routes are noindex", notWritten);
});
