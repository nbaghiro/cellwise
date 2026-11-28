import { SITE } from "../../src/contract/testids";
import {
    attachReference,
    expect,
    REFERENCES,
    SITE_ROUTES,
    snapshot,
    surface,
    test,
    tid,
} from "../../src/support";
import { URLS } from "../../urls";

// Ids from .docs/e2e-surfaces.md, VIS-SITE. The visual project's base URL is the web app, so site
// pages are opened on the site's own URL. Baselines come from CI and are approved against
// .scratchpad/site/index.html with the Green background.

const site = (path: string) => new URL(path, URLS.site).href;
const PHONE = { width: 412, height: 915 };

surface("VIS-SITE", () => {
    test("VIS-SITE-01 the home page matches its baseline on desktop and phone", async ({
        page,
    }) => {
        const [ref] = REFERENCES["VIS-SITE"] ?? [];
        await page.goto(site(SITE_ROUTES.home));
        await expect(tid(page, SITE.headline)).toBeVisible();
        await snapshot(page, "VIS-SITE", "home-desktop", { fullPage: true });
        if (ref) await attachReference(page, ref, "home-desktop");

        await page.setViewportSize(PHONE);
        await page.goto(site(SITE_ROUTES.home));
        await expect(tid(page, SITE.headline)).toBeVisible();
        await snapshot(page, "VIS-SITE", "home-phone", { fullPage: true });
        if (ref) await attachReference(page, ref, "home-phone");
    });

    test("VIS-SITE-02 pricing, a unit page, a legal page and the 404 match", async ({ page }) => {
        const pages: [name: string, path: string, ready: string][] = [
            ["pricing", SITE_ROUTES.pricing, SITE.pricing],
            ["unit-formulas", SITE_ROUTES.unit("formulas"), SITE.unitPage],
            ["privacy", SITE_ROUTES.privacy, SITE.legal],
            ["not-found", "/nothing-here", SITE.notFound],
        ];
        for (const [name, path, ready] of pages) {
            await page.goto(site(path));
            await expect(tid(page, ready), name).toBeVisible();
            await snapshot(page, "VIS-SITE", name, { fullPage: true });
        }
    });
});
