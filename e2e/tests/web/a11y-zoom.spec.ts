import { GRID, PLAYER, SHELL } from "../../src/contract/testids";
import { APP_ROUTES, expect, surface, test, tid } from "../../src/support";
import { IDS } from "../api/api-stand-ins";
import { scrollsSideways } from "./a11y-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-ZOOM. 200% zoom on a 1280x900 window leaves 640x450 CSS
// pixels, so the journey sets that viewport. The site's half of A11Y-ZOOM-02 can't run here: the
// web project starts no site server (see the open issue on splitting the journey).

const SCREENS = [
    APP_ROUTES.library,
    APP_ROUTES.course(IDS.starterCourse),
    APP_ROUTES.unit(IDS.unit),
    APP_ROUTES.badges,
    APP_ROUTES.reference,
    APP_ROUTES.profile,
    APP_ROUTES.signIn,
];

surface("A11Y-ZOOM", () => {
    test("A11Y-ZOOM-01 at 200% zoom nothing is lost and the grid scrolls inside itself", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 640, height: 450 });
        for (const path of SCREENS) {
            await page.goto(path);
            const heading = tid(page, SHELL.screen).getByRole("heading", { level: 1 });
            await expect(heading, path).toBeVisible();
            expect(await scrollsSideways(page), path).toBe(false);
            await expect(tid(page, SHELL.accountButton), path).toBeVisible();
        }

        await page.goto(APP_ROUTES.exercise(IDS.firstOfUnit));
        await expect(tid(page, PLAYER.task)).toBeVisible();
        const body = tid(tid(page, PLAYER.stage), GRID.body);
        await expect(body).toBeVisible();
        expect(await scrollsSideways(page), "exercise").toBe(false);
        const overflow = await body.evaluate((el) => getComputedStyle(el).overflowX);
        expect(["auto", "scroll"], "the grid scrolls inside itself").toContain(overflow);
        await expect(tid(page, PLAYER.feedback)).toBeInViewport();
    });

    test("A11Y-ZOOM-02 at 320px wide the app has no sideways page scroll", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        for (const path of [...SCREENS, APP_ROUTES.exercise(IDS.firstOfUnit)]) {
            await page.goto(path);
            await expect(tid(page, SHELL.screen), path).toBeVisible();
            expect(await scrollsSideways(page), path).toBe(false);
        }
    });
});
