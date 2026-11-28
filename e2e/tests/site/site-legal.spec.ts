import { SITE } from "../../src/contract/testids";
import { expect, SITE_ROUTES, surface, test, tid } from "../../src/support";
import { openHome, STILL } from "./site";

// Ids from .docs/e2e-surfaces.md, SITE-LEGAL.

const PAGES = [
    [SITE_ROUTES.privacy, /Privacy/],
    [SITE_ROUTES.terms, /Terms/],
    [SITE_ROUTES.cookies, /Cookie/],
] as const;

surface("SITE-LEGAL", () => {
    test.use(STILL);

    test("SITE-LEGAL-01 privacy, terms and cookies render with a date and the company", async ({
        page,
    }) => {
        for (const [path, heading] of PAGES) {
            await page.goto(path);
            const legal = tid(page, SITE.legal);
            await expect(legal.getByRole("heading", { level: 1 }), path).toHaveText(heading);
            await expect(legal, path).toContainText(/Last updated \d{1,2} [A-Z][a-z]+ \d{4}/);
            await expect(legal, path).toContainText("GalleoApp, Inc.");
        }
    });

    test("SITE-LEGAL-02 the privacy page names its processors and explains deletion", async ({
        page,
    }) => {
        await page.goto(SITE_ROUTES.privacy);
        const legal = tid(page, SITE.legal);
        await expect(legal).toContainText("Neon");
        await expect(legal).toContainText("Stripe");
        await expect(legal).toContainText("Sentry");
        await expect(legal).toContainText(/analytics/i);
        await expect(legal).toContainText(/delete your account/i);
    });

    test("SITE-LEGAL-03 the cookie notice shows only for non-essential cookies, and No stops them", async ({
        page,
        context,
    }) => {
        await openHome(page);
        const notice = tid(page, SITE.cookieNotice);
        if ((await notice.count()) === 0) {
            await page.waitForLoadState("networkidle");
            expect(await context.cookies(), "no notice, so no cookies").toEqual([]);
            return;
        }
        await expect(notice).toBeVisible();
        await notice.getByRole("button", { name: "No", exact: true }).click();
        await expect(notice).toBeHidden();
        await page.reload();
        await page.waitForLoadState("networkidle");
        await expect(notice).toHaveCount(0);
        const names = (await context.cookies()).map((cookie) => cookie.name);
        expect(names.every((name) => /consent/i.test(name))).toBe(true);
    });
});
