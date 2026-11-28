import type { Page } from "@playwright/test";
import { ATTR, FMT, GRID } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    pending,
    selector,
    SheetGrid,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-FIT. The harness pads `orders` to a full sheet; `&fill=false`
// mounts it compact, sized to its nine rows and five columns.

async function openGrid(page: Page, path = APP_ROUTES.harnessGrid("orders")): Promise<SheetGrid> {
    await page.goto(path);
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const pageOverflow = (page: Page) =>
    page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);

async function height(grid: SheetGrid): Promise<number> {
    return (await grid.root.boundingBox())?.height ?? 0;
}

surface("GRID-FIT", () => {
    test("GRID-FIT-01 a padded grid grows to the free height and scrolls inside itself", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        const viewport = page.viewportSize()?.height ?? 0;
        const box = await grid.root.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThan(viewport / 2);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewport + 1);
        const scrolls = await grid.body.evaluate((node) => {
            for (let el: Element | null = node; el; el = el.parentElement)
                if (
                    el.scrollHeight > el.clientHeight + 1 &&
                    getComputedStyle(el).overflowY !== "visible"
                )
                    return true;
            return false;
        });
        expect(scrolls).toBe(true);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    });

    test("GRID-FIT-02 the sheet follows the window as it shrinks and grows", async ({ page }) => {
        const grid = await openGrid(page);
        const width = await page.evaluate(() => window.innerWidth);
        await page.setViewportSize({ width, height: 900 });
        await grid.ready();
        const tall = await height(grid);
        await page.setViewportSize({ width, height: 520 });
        await expect.poll(() => height(grid)).toBeLessThan(tall - 200);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => height(grid)).toBeGreaterThan(tall - 5);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    });

    test("GRID-FIT-03 two sheets side by side end on the same line", async ({ page, isMobile }) => {
        test.skip(isMobile, "The format step puts its sheets side by side on a desktop");
        pending("FMT-FORMAT");
        await page.goto(APP_ROUTES.harnessFormat("format"));
        const target = new SheetGrid(tid(page, FMT.format.target));
        const yours = new SheetGrid(tid(page, FMT.format.yours));
        await target.ready();
        await yours.ready();
        await expect(target.viewport).toBeVisible();
        await expect(yours.viewport).toBeVisible();
        const bottom = async (grid: SheetGrid) => {
            const box = await grid.viewport.boundingBox();
            if (!box || box.height <= 0) throw new Error("The sheet has no visible viewport");
            return box.y + box.height;
        };
        await expect
            .poll(async () => Math.abs((await bottom(target)) - (await bottom(yours))))
            .toBeLessThanOrEqual(2);
    });

    test("GRID-FIT-04 a compact grid is sized to its data with no padding rows", async ({
        page,
    }) => {
        const grid = await openGrid(page, `${APP_ROUTES.harnessGrid("orders")}&fill=false`);
        await expect(grid.root.locator(selector(GRID.rowHeader))).toHaveCount(10);
        await expect(grid.root.locator(selector(GRID.colHeader))).toHaveCount(5);
        await expect(grid.root.locator(selector(GRID.rowHeader, ATTR.value, "11"))).toHaveCount(0);
        const scrolls = await grid.body.evaluate((n) => n.scrollHeight > n.clientHeight + 1);
        expect(scrolls).toBe(false);
    });
});
