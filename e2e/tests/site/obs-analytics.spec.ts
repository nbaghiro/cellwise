import type { Page } from "@playwright/test";
import { SITE } from "../../src/contract/testids";
import { SITE_ROUTES, SheetGrid, expect, surface, test, tid } from "../../src/support";
import { catchAnalytics } from "../web/obs-helpers";

// Ids from .docs/e2e-surfaces.md, OBS-ANALYTICS, for the site. The app's events are in tests/web.
// The try-it is the Subtotal exercise from .scratchpad/site/kit.js: =B2*C2 in D2.

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function solveTry(page: Page): Promise<SheetGrid> {
    const grid = new SheetGrid(tid(page, SITE.tryGrid));
    await grid.enter("D2", "=B2*C2");
    await expect(tid(page, SITE.tryStatus)).toContainText("Right: $54.00.");
    return grid;
}

surface("OBS-ANALYTICS", () => {
    test("OBS-ANALYTICS-02 after declining non-essential cookies no events are sent", async ({
        page,
    }) => {
        const events = await catchAnalytics(page);
        await page.goto(SITE_ROUTES.home);
        const notice = tid(page, SITE.cookieNotice);
        await expect(notice).toBeVisible();
        await notice.getByRole("button", { name: "No" }).click();
        await expect(notice).toBeHidden();

        await solveTry(page);
        await page.goto(SITE_ROUTES.pricing);
        await page.goto(SITE_ROUTES.home);
        await expect(tid(page, SITE.cookieNotice)).toHaveCount(0);
        expect(events).toEqual([]);
    });

    test("OBS-ANALYTICS-03 solving the try-it sends one try_solved event", async ({ page }) => {
        const events = await catchAnalytics(page);
        await page.goto(SITE_ROUTES.home);
        const notice = tid(page, SITE.cookieNotice);
        if (await notice.isVisible()) await notice.getByRole("button", { name: "Yes" }).click();

        const grid = await solveTry(page);
        // Editing D2 after it passed doesn't send it again.
        await grid.enter("D2", "=C2*B2");
        await expect.poll(() => events.filter((e) => e.name === "try_solved").length).toBe(1);
        expect(events.filter((e) => e.name === "try_solved")).toHaveLength(1);
    });
});
