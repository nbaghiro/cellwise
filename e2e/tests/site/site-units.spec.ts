import { ATTR, SITE } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    item,
    pending,
    SITE_ROUTES,
    surface,
    test,
    tid,
} from "../../src/support";
import { expectAppLink, homeCounts, openHome, STILL, unitSlugs } from "./site";

// Ids from .docs/e2e-surfaces.md, SITE-UNITS.

const LAUNCH_UNITS = 15;

surface("SITE-UNITS", () => {
    test.use(STILL);

    test("SITE-UNITS-01 the units list has a row per unit with its counts", async ({ page }) => {
        await openHome(page);
        const { units, exercises } = await homeCounts(page);
        expect(units).toBe(LAUNCH_UNITS);
        const rows = tid(tid(page, SITE.units), SITE.unitRow);
        await expect(rows).toHaveCount(LAUNCH_UNITS);
        let total = 0;
        for (const row of await rows.all()) {
            await expect(row.locator("svg").first()).toBeVisible();
            const lines = (await row.innerText())
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean);
            expect(lines.length, "name, blurb, exercises and minutes").toBeGreaterThanOrEqual(4);
            const text = lines.join(" ");
            const count = /(\d+) exercises/.exec(text);
            expect(count, text).not.toBeNull();
            expect(text).toMatch(/\d+ min/);
            total += Number(count?.[1]);
        }
        expect(total).toBe(exercises);
    });

    test("SITE-UNITS-02 a unit row opens its site page, which links into the app", async ({
        page,
    }) => {
        pending("SITE-UNITPAGE");
        await openHome(page);
        const [slug = ""] = await unitSlugs(page);
        await item(page, SITE.unitRow, ATTR.unit, slug).click();
        await expect(page).toHaveURL(new RegExp(`${SITE_ROUTES.unit(slug)}$`));
        await expect(tid(page, SITE.unitPage)).toBeVisible();
        await expectAppLink(tid(page, SITE.unitPageCta), APP_ROUTES.unit(slug));
    });
});
