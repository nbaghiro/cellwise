import { SITE } from "../../src/contract/testids";
import { box, expect, isPhone, openHome, STILL, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-PHONE. (phone): site-mobile only.

const SECTIONS = [SITE.features, SITE.try, SITE.units, SITE.pricing] as const;

surface("SITE-PHONE", () => {
    test.use(STILL);
    test.beforeEach(({ page }) => {
        test.skip(!isPhone(page), "Phone width only");
    });

    test("SITE-PHONE-01 every section fits with 16px gutters; bento and plans stack", async ({
        page,
    }) => {
        await openHome(page);
        const width = await page.evaluate(() => document.documentElement.clientWidth);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
            width,
        );
        for (const id of SECTIONS) {
            const section = await box(tid(page, id));
            expect(Math.round(section.x), id).toBe(16);
            expect(Math.round(width - section.x - section.width), id).toBe(16);
        }
        for (const id of [SITE.featureCard, SITE.plan]) {
            const boxes = await Promise.all((await tid(page, id).all()).map((el) => box(el)));
            expect(boxes.length, id).toBeGreaterThan(1);
            const first = boxes[0];
            for (const other of boxes) {
                expect(Math.round(other.x), id).toBe(Math.round(first?.x ?? 0));
                expect(Math.round(other.width), id).toBe(Math.round(first?.width ?? 0));
            }
        }
    });

    test("SITE-PHONE-02 the headline wraps in its merged cells and nothing lights on touch", async ({
        page,
    }) => {
        await openHome(page);
        const width = await page.evaluate(() => document.documentElement.clientWidth);
        const headline = await box(tid(page, SITE.headline));
        const lineHeight = await tid(page, SITE.headline).evaluate((el) =>
            parseFloat(getComputedStyle(el).lineHeight),
        );
        expect(headline.height).toBeGreaterThan(lineHeight * 1.5);
        expect(headline.x).toBeGreaterThanOrEqual(16);
        expect(headline.x + headline.width).toBeLessThanOrEqual(width - 16 + 1);
        const hero = await box(tid(page, SITE.hero));
        await page.touchscreen.tap(hero.x + hero.width - 30, hero.y + 20);
        await expect(tid(page, SITE.heroSheetLabel)).not.toHaveText(/[A-Z]+\d+/);
    });

    test("SITE-PHONE-03 the preview scales down or shows a still image", async ({ page }) => {
        await openHome(page);
        const width = await page.evaluate(() => document.documentElement.clientWidth);
        const preview = tid(page, SITE.preview);
        const outer = await box(preview);
        expect(outer.x).toBeGreaterThanOrEqual(0);
        expect(outer.x + outer.width).toBeLessThanOrEqual(width);
        const still = preview.locator("img");
        if ((await still.count()) > 0) {
            await expect(still.first()).toBeVisible();
            await expect(still.first()).toHaveAttribute("alt", /\S/);
            return;
        }
        const scaled = tid(preview, SITE.previewFrame);
        const frame = await box(scaled.locator(":scope > *").first());
        const parent = await box(scaled);
        expect(Math.abs(frame.width - parent.width)).toBeLessThanOrEqual(1);
        expect(frame.height).toBeGreaterThan(120);
    });
});
