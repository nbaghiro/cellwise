import type { Page } from "@playwright/test";
import { SITE } from "../../src/contract/testids";
import { box, cellParts, expect, openHome, STILL, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-HEROSHEET. (desktop): hover and drag need a pointer.

// The hero sheet's cells, as in the reference script.
const CW = 92;
const RH = 28;
const CELL = /^[A-Z]+\d+$/;
const MERGED = /^[A-Z]+\d+, merged$/;
const RANGE = /^([A-Z]+\d+):([A-Z]+\d+)\s+Count (\d+)$/;

const label = (page: Page) => tid(page, SITE.heroSheetLabel);

async function labelAt(page: Page, x: number, y: number): Promise<string> {
    await page.mouse.move(x, y);
    await expect(label(page)).toHaveText(/\S/);
    return (await label(page).innerText()).trim();
}

/** A point in the band above the headline, clear of the nav and the merged cells. */
async function openSpot(page: Page): Promise<{ x: number; y: number }> {
    const hero = await box(tid(page, SITE.hero));
    return { x: hero.x + hero.width - 520, y: hero.y + 14 };
}

surface("SITE-HEROSHEET", () => {
    test.use(STILL);
    test.beforeEach(({ isMobile }) => {
        test.skip(isMobile, "Desktop only");
    });

    test("SITE-HEROSHEET-01 the cell under the pointer is highlighted and named", async ({
        page,
    }) => {
        await openHome(page);
        const { x, y } = await openSpot(page);
        const here = await labelAt(page, x, y);
        expect(here).toMatch(CELL);
        const right = cellParts(await labelAt(page, x + CW, y));
        const down = cellParts(await labelAt(page, x, y + RH));
        const start = cellParts(here);
        expect(right).toEqual({ col: start.col + 1, row: start.row });
        expect(down).toEqual({ col: start.col, row: start.row + 1 });
    });

    test("SITE-HEROSHEET-02 hovering the headline highlights the whole merged cell", async ({
        page,
    }) => {
        await openHome(page);
        const headline = await box(tid(page, SITE.headline));
        const centre = await labelAt(
            page,
            headline.x + headline.width / 2,
            headline.y + headline.height / 2,
        );
        expect(centre).toMatch(MERGED);
        expect(await labelAt(page, headline.x + 6, headline.y + 6)).toBe(centre);
    });

    test("SITE-HEROSHEET-03 dragging selects a range with its count", async ({ page }) => {
        await openHome(page);
        const { x, y } = await openSpot(page);
        const from = cellParts(await labelAt(page, x, y));
        await page.mouse.down();
        await page.mouse.move(x + 3 * CW, y + 3 * RH, { steps: 6 });
        await expect(label(page)).toHaveText(RANGE);
        const [, a = "", b = "", count] = RANGE.exec((await label(page).innerText()).trim()) ?? [];
        await page.mouse.up();
        expect(count).toBe("16");
        expect(cellParts(a)).toEqual(from);
        expect(cellParts(b)).toEqual({ col: from.col + 3, row: from.row + 3 });
    });

    test("SITE-HEROSHEET-04 a selection across the headline grows to cover it", async ({
        page,
    }) => {
        await openHome(page);
        const headline = await box(tid(page, SITE.headline));
        const hero = await box(tid(page, SITE.hero));
        const above = headline.y - 40;
        const lastCol = cellParts(await labelAt(page, headline.x + headline.width - 4, above)).col;
        const lastRow = cellParts(
            await labelAt(page, hero.x + hero.width - 30, headline.y + headline.height - 4),
        ).row;

        await labelAt(page, headline.x + 20, above);
        await page.mouse.down();
        await page.mouse.move(headline.x + 20 + CW, headline.y + 10, { steps: 6 });
        await expect(label(page)).toHaveText(RANGE);
        const [, , b = ""] = RANGE.exec((await label(page).innerText()).trim()) ?? [];
        await page.mouse.up();
        const end = cellParts(b);
        expect(end.col).toBeGreaterThanOrEqual(lastCol);
        expect(end.row).toBeGreaterThanOrEqual(lastRow);
    });

    test("SITE-HEROSHEET-05 pressing on a link or the preview starts no selection", async ({
        page,
    }) => {
        await openHome(page);
        const { x, y } = await openSpot(page);
        const preview = await box(tid(page, SITE.preview));
        await page.mouse.move(preview.x + preview.width / 2, preview.y + 40);
        await page.mouse.down();
        await page.mouse.move(x, y, { steps: 6 });
        await expect(label(page)).not.toHaveText(/Count/);
        await page.mouse.up();
        await expect(label(page)).not.toHaveText(/Count/);

        const link = await box(tid(page, SITE.start));
        await page.mouse.move(link.x + link.width / 2, link.y + link.height / 2);
        await page.mouse.down();
        await page.mouse.move(x, y, { steps: 6 });
        await expect(label(page)).not.toHaveText(/Count/);
        await page.mouse.up();
    });

    test("SITE-HEROSHEET-06 clicking outside the canvas clears the selection", async ({ page }) => {
        await openHome(page);
        const { x, y } = await openSpot(page);
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + CW, y + RH, { steps: 4 });
        await page.mouse.up();
        // The gutter below the canvas can sit past the fold, so bring it into view first.
        const before = await box(tid(page, SITE.heroSheet));
        await page.mouse.wheel(
            0,
            Math.max(0, before.y + before.height + 120 - (page.viewportSize()?.height ?? 720)),
        );
        const sheet = await box(tid(page, SITE.heroSheet));
        const hero = await box(tid(page, SITE.hero));
        // The gutter beside the preview, inside the hero but below the canvas.
        const spot = { x: hero.x + 8, y: sheet.y + sheet.height + 20 };
        expect(spot.y).toBeLessThan(hero.y + hero.height);
        await page.mouse.click(spot.x, spot.y);
        await expect(label(page)).not.toHaveText(/:|Count/);
    });

    test("SITE-HEROSHEET-07 after a resize the merged cells line up with the text again", async ({
        page,
    }) => {
        await openHome(page);
        await page.setViewportSize({ width: 960, height: 800 });
        for (const id of [SITE.headline, SITE.sub]) {
            await expect
                .poll(async () => {
                    const el = await box(tid(page, id));
                    const first = await labelAt(page, el.x + 6, el.y + 6);
                    const last = await labelAt(page, el.x + el.width - 6, el.y + el.height - 6);
                    return MERGED.test(first) && first === last;
                })
                .toBe(true);
        }
    });

    test("SITE-HEROSHEET-08 drawing pauses while the hero is out of view", async ({ page }) => {
        await page.addInitScript((id) => {
            window.heroDraws = 0;
            const proto = CanvasRenderingContext2D.prototype;
            for (const name of ["clearRect", "fillRect", "strokeRect", "fillText"] as const) {
                const original = Object.getOwnPropertyDescriptor(proto, name)?.value as unknown;
                if (typeof original !== "function") continue;
                Object.defineProperty(proto, name, {
                    configurable: true,
                    value(this: CanvasRenderingContext2D, ...args: unknown[]) {
                        if (this.canvas.closest(`[data-testid="${id}"]`))
                            window.heroDraws = (window.heroDraws ?? 0) + 1;
                        Reflect.apply(original, this, args);
                    },
                });
            }
        }, SITE.heroSheet);
        await openHome(page);
        const draws = () => page.evaluate(() => window.heroDraws ?? 0);

        const features = await box(tid(page, SITE.features));
        await page.evaluate((top) => {
            scrollTo(0, top);
        }, features.y + features.height);
        await expect(tid(page, SITE.heroSheet)).not.toBeInViewport();
        await page.clock.runFor(500);
        await page.evaluate(() => {
            window.heroDraws = 0;
        });
        for (let i = 0; i < 5; i++) await page.mouse.move(200 + i * 40, 300 + i * 20);
        await page.clock.runFor(3000);
        expect(await draws()).toBe(0);

        await page.evaluate(() => {
            scrollTo(0, 0);
        });
        await expect(tid(page, SITE.heroSheet)).toBeInViewport();
        const { x, y } = await openSpot(page);
        await page.mouse.move(x, y);
        await page.clock.runFor(500);
        await expect.poll(draws).toBeGreaterThan(0);
    });
});
