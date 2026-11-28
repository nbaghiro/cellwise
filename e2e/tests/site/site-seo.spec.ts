import { URLS } from "../../urls";
import { expect, SITE_ROUTES, surface, test } from "../../src/support";
import { openHome, unitSlugs } from "./site";

// Ids from .docs/e2e-surfaces.md, SITE-SEO. Runs in the site projects and site-build; the
// journeys tagged (build) skip on the dev server. SITE-SEO-04 is about the app's pages, so it
// lives in tests/cross/site-seo.spec.ts.

const PAGES = [
    SITE_ROUTES.home,
    SITE_ROUTES.pricing,
    SITE_ROUTES.unit("formulas"),
    SITE_ROUTES.privacy,
    SITE_ROUTES.terms,
    SITE_ROUTES.cookies,
];

const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? "");

surface("SITE-SEO", () => {
    test("SITE-SEO-01 every page has a unique title, description and canonical link", async ({
        page,
        baseURL,
    }) => {
        const titles = new Set<string>();
        const descriptions = new Set<string>();
        for (const path of PAGES) {
            await page.goto(path);
            await expect(page.locator("html"), path).toHaveAttribute("lang", "en");
            const title = await page.title();
            const description = await page
                .locator('meta[name="description"]')
                .getAttribute("content");
            const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
            expect(title, path).toMatch(/Cellwise/);
            expect(description, path).toBeTruthy();
            expect(canonical, path).toMatch(/^https?:\/\//);
            const url = new URL(canonical ?? "");
            expect(url.pathname.replace(/\/$/, "") || "/", path).toBe(
                path.replace(/\/$/, "") || "/",
            );
            if (baseURL === URLS.sitePreview)
                expect(url.origin).toBe(new URL(URLS.sitePreview).origin);
            titles.add(title);
            descriptions.add(description ?? "");
        }
        expect(titles.size).toBe(PAGES.length);
        expect(descriptions.size).toBe(PAGES.length);
    });

    test("SITE-SEO-02 the sitemap lists site pages on the SITE_URL origin", async ({
        page,
        request,
        baseURL,
    }) => {
        test.skip(baseURL !== URLS.sitePreview, "The sitemap is build output");
        const index = await request.get(SITE_ROUTES.sitemap);
        expect(index.status()).toBe(200);
        const sitemaps = locs(await index.text());
        expect(sitemaps.length).toBeGreaterThan(0);
        const origin = new URL(URLS.sitePreview).origin;
        const urls: string[] = [];
        for (const sitemap of sitemaps) {
            expect(new URL(sitemap).origin).toBe(origin);
            const pages = await request.get(new URL(sitemap).pathname);
            expect(pages.status()).toBe(200);
            urls.push(...locs(await pages.text()));
        }
        expect(urls.filter((url) => new URL(url).origin !== origin)).toEqual([]);
        const paths = urls.map((url) => new URL(url).pathname.replace(/(.)\/$/, "$1"));
        await openHome(page);
        const expected = [
            SITE_ROUTES.home,
            SITE_ROUTES.pricing,
            SITE_ROUTES.privacy,
            SITE_ROUTES.terms,
            SITE_ROUTES.cookies,
            ...(await unitSlugs(page)).map((slug) => SITE_ROUTES.unit(slug)),
        ];
        for (const path of expected) expect(paths, path).toContain(path);
        const appRoutes =
            /^\/(course|unit|exercise|badges|reference|profile|sign-in|billing|u|dev)(\/|$)/;
        expect(paths.filter((path) => appRoutes.test(path))).toEqual([]);
    });

    test("SITE-SEO-03 robots.txt allows the site and points to the sitemap", async ({
        request,
        baseURL,
    }) => {
        const response = await request.get(SITE_ROUTES.robots);
        expect(response.status()).toBe(200);
        const robots = await response.text();
        const disallowsAll = /^Disallow:\s*\/\s*$/m.test(robots);
        if ((baseURL ?? "").includes("staging")) {
            expect(disallowsAll).toBe(true);
            return;
        }
        expect(robots).toMatch(/^User-agent:\s*\*/m);
        expect(disallowsAll).toBe(false);
        const sitemap = /^Sitemap:\s*(\S+)\s*$/m.exec(robots)?.[1] ?? "";
        expect(new URL(sitemap).pathname).toBe(SITE_ROUTES.sitemap);
        if (baseURL === URLS.sitePreview)
            expect(new URL(sitemap).origin).toBe(new URL(URLS.sitePreview).origin);
    });
});
