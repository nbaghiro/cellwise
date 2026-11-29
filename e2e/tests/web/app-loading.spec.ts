import {
    ATTR,
    ERROR,
    EXTABLE,
    GRID,
    LIBRARY,
    PLAYER,
    SHELL,
    UNIT,
} from "../../src/contract/testids";
import {
    item,
    API_ROUTES,
    APP_ROUTES,
    badgeLabel,
    doneWith,
    expect,
    IDS,
    LOCK,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Page, Route } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-LOADING. Not designed. The outline ships with the app, so
// only exercise bodies load; the journeys hold, abort or release requests with page.route.

const FREE = IDS.firstOfUnit;
const body = (id: string) => `**${API_ROUTES.exercise(id)}`;
const ANY_API = "**/api/**";
// What a browser logs for a request aborted on purpose.
const ABORTED = /Failed to load resource|net::ERR_FAILED|Could not connect to the server/;

/** Holds every request matching the pattern until release() is called. */
async function hold(page: Page, pattern: string): Promise<{ release: () => Promise<void> }> {
    const held: Route[] = [];
    let open = false;
    await page.route(pattern, async (route) => {
        if (open) await route.continue();
        else held.push(route);
    });
    return {
        release: async () => {
            open = true;
            await Promise.all(held.splice(0).map((route) => route.continue()));
        },
    };
}

surface("APP-LOADING", () => {
    test("APP-LOADING-01 a slow exercise shows a placeholder, then focuses the grid", async ({
        page,
    }) => {
        const exercise = await hold(page, body(FREE));
        await page.goto(APP_ROUTES.exercise(FREE));
        await expect(tid(page, SHELL.topbar)).toBeVisible();
        await expect(tid(page, PLAYER.loading)).toHaveAttribute("aria-busy", "true");
        await expect(tid(page, GRID.root)).toHaveCount(0);
        await exercise.release();
        await expect(tid(page, PLAYER.loading)).toHaveCount(0);
        await expect(tid(page, PLAYER.root)).toBeVisible();
        const grid = tid(page, GRID.root);
        await expect(grid).toHaveAttribute(ATTR.state, "ready");
    });

    test.describe("with the API down", () => {
        test.use({ allowedErrors: [ABORTED] });

        test("APP-LOADING-02 the library and units show from the app's outline", async ({
            page,
            seedProgress,
        }) => {
            await seedProgress(doneWith([FREE], "2026-11-12T10:00:00Z"));
            await page.goto(APP_ROUTES.library);
            await expect(tid(page, SHELL.badgeCount)).toHaveText(badgeLabel(1));
            await page.route(ANY_API, (route) => route.abort());
            await expect(tid(page, LIBRARY.unitCard).first()).toBeVisible();
            await item(page, LIBRARY.unitCard, ATTR.unit, LOCK.unit).click();
            await expect(tid(page, UNIT.root)).toBeVisible();
            await expect(tid(page, SHELL.badgeCount)).toHaveText(badgeLabel(1));
            await expect(tid(page, EXTABLE.row).first()).toBeVisible();
            await expect(tid(page, ERROR.root)).toHaveCount(0);
        });

        test("APP-LOADING-03 a failed exercise load offers Try again and links back to its unit", async ({
            page,
        }) => {
            await page.route(body(FREE), (route) => route.abort());
            await page.goto(APP_ROUTES.exercise(FREE));
            const error = tid(page, ERROR.root);
            await expect(error).toContainText(/couldn.t be loaded/i);
            await expect(tid(error, ERROR.retry)).toHaveText("Try again");
            await error.getByRole("link", { name: new RegExp(LOCK.unitName) }).click();
            await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(LOCK.unit)}$`));
        });

        test("APP-LOADING-04 Try again loads the exercise without a page reload", async ({
            page,
        }) => {
            await page.route(body(FREE), (route) => route.abort());
            await page.goto(APP_ROUTES.exercise(FREE));
            await expect(tid(page, ERROR.root)).toBeVisible();
            await page.evaluate(() => {
                document.documentElement.dataset["e2eMarker"] = "same page";
            });
            await page.unroute(body(FREE));
            await tid(page, ERROR.retry).click();
            await expect(tid(page, GRID.root)).toHaveAttribute(ATTR.state, "ready");
            await expect(tid(page, ERROR.root)).toHaveCount(0);
            await expect(page.locator("html")).toHaveAttribute("data-e2e-marker", "same page");
        });

        test("APP-LOADING-05 a failed preview shows the same message, nothing read-only", async ({
            page,
        }) => {
            await page.route(`${body(IDS.pro)}/preview`, (route) => route.abort());
            await page.goto(APP_ROUTES.exercise(IDS.pro));
            await expect(tid(page, ERROR.root)).toContainText(/couldn.t be loaded/i);
            await expect(tid(page, PLAYER.readOnly)).toHaveCount(0);
        });
    });
});
