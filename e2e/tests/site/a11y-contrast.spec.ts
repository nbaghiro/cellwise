import { SITE } from "../../src/contract/testids";
import { SITE_ROUTES, expect, selector, surface, test, tid } from "../../src/support";
import { lowContrast } from "../web/a11y-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-CONTRAST, for the site. The app's checks are in tests/web.
// Reduced motion shows every section at once instead of fading each in.

test.use({ contextOptions: { reducedMotion: "reduce" } });

surface("A11Y-CONTRAST", () => {
    test("A11Y-CONTRAST-02 white and muted text on the green band pass", async ({ page }) => {
        await page.goto(SITE_ROUTES.home);
        const hero = tid(page, SITE.hero);
        await expect(hero).toBeVisible();
        await expect(tid(hero, SITE.headline)).toBeVisible();
        await expect(tid(hero, SITE.sub)).toBeVisible();
        // The preview window sits on the band but carries the app's own paper colours.
        expect(
            await lowContrast(page, {
                root: selector(SITE.hero),
                skip: `${selector(SITE.preview)}, ${selector(SITE.floats)}`,
            }),
        ).toEqual([]);
        expect(await lowContrast(page, { root: selector(SITE.close) })).toEqual([]);
    });

    test("A11Y-CONTRAST-05 the inverted nav passes contrast on the band", async ({ page }) => {
        await page.goto(SITE_ROUTES.home);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        const nav = tid(page, SITE.nav);
        await expect(nav).toBeVisible();
        await expect(tid(nav, SITE.logIn)).toBeVisible();
        expect(await lowContrast(page, { root: selector(SITE.nav) })).toEqual([]);
    });
});
