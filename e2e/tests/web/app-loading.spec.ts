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
    API_ROUTES,
    APP_ROUTES,
    badgeLabel,
    doneWith,
    expect,
    LOCK,
    pending,
    signIn,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Page, Route } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-LOADING. Not designed; the journeys hold, abort or release
// requests with page.route instead of waiting on timers.

const CATALOG = `**${API_ROUTES.catalog}*`;
const EXERCISE = `**${API_ROUTES.exercise(LOCK.id)}*`;
const ANY_API = "**/api/**";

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

async function abortApi(page: Page): Promise<void> {
    await page.route(ANY_API, (route) => route.abort());
}

surface("APP-LOADING", () => {
    // One pattern: a two-item array here would read as Playwright's [value, options] tuple.
    test.use({
        allowedErrors: [
            /Failed to load resource|net::ERR_FAILED|Could not connect to the server|WebKit encountered an internal error/,
        ],
    });

    test("APP-LOADING-01 a slow catalogue shows the shell and a placeholder", async ({ page }) => {
        const catalog = await hold(page, CATALOG);
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.topbar)).toBeVisible();
        const courses = tid(page, LIBRARY.courses);
        await expect(courses).toBeVisible();
        await expect(courses).toHaveAttribute("aria-busy", "true");
        await expect(tid(page, LIBRARY.courseCard)).toHaveCount(0);
        const before = await tid(page, LIBRARY.units).boundingBox();
        await catalog.release();
        await expect(tid(page, LIBRARY.courseCard).first()).toBeVisible();
        await expect(courses).not.toHaveAttribute("aria-busy", "true");
        const after = await tid(page, LIBRARY.units).boundingBox();
        expect(after?.y, "no layout jump above the units").toBe(before?.y);
    });

    test("APP-LOADING-02 units and exercises show placeholders while loading", async ({ page }) => {
        const catalog = await hold(page, CATALOG);
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        await expect(tid(page, UNIT.root)).toHaveAttribute("aria-busy", "true");
        await expect(tid(page, EXTABLE.row)).toHaveCount(0);
        await catalog.release();
        await expect(tid(page, EXTABLE.row).first()).toBeVisible();

        const exercise = await hold(page, EXERCISE);
        await page.goto(APP_ROUTES.exercise(LOCK.id));
        await expect(tid(page, PLAYER.root)).toHaveAttribute("aria-busy", "true");
        await expect(tid(page, GRID.root)).toHaveCount(0);
        await exercise.release();
        const grid = tid(page, GRID.root);
        await expect(grid).toHaveAttribute(ATTR.state, "ready");
        await expect(tid(grid, GRID.body)).toBeFocused();
    });

    test("APP-LOADING-03 signed out with the API down, the library offers Try again", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(doneWith([LOCK.id], "2026-11-12T10:00:00Z"));
        await abortApi(page);
        await page.goto(APP_ROUTES.library);
        const error = tid(page, ERROR.root);
        await expect(error).toContainText(/couldn.t be loaded/i);
        await expect(tid(error, ERROR.retry)).toHaveText("Try again");
        await expect(tid(page, SHELL.badgeCount)).toHaveText(badgeLabel(1));
    });

    test("APP-LOADING-04 signed in with the API down, cached data shows", async ({ page }) => {
        pending("ACCT-EMAIL");
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const rows = await tid(page, EXTABLE.row).count();
        expect(rows).toBeGreaterThan(0);
        await abortApi(page);
        await page.reload();
        await expect(tid(page, EXTABLE.row)).toHaveCount(rows);
        await page.goto(APP_ROUTES.unit("lookups"));
        await expect(tid(page, ERROR.root)).toContainText(/couldn.t be loaded/i);
        await expect(tid(page, ERROR.retry)).toHaveText("Try again");
    });

    test("APP-LOADING-05 Try again loads the screen without a page reload", async ({ page }) => {
        await abortApi(page);
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, ERROR.root)).toBeVisible();
        await page.evaluate(() => {
            document.documentElement.dataset["e2eMarker"] = "same page";
        });
        await page.unroute(ANY_API);
        await tid(page, ERROR.retry).click();
        await expect(tid(page, LIBRARY.courseCard).first()).toBeVisible();
        await expect(tid(page, ERROR.root)).toHaveCount(0);
        await expect(page.locator("html")).toHaveAttribute("data-e2e-marker", "same page");
    });

    test("APP-LOADING-06 a failed exercise load links back to its unit", async ({ page }) => {
        await page.route(EXERCISE, (route) => route.abort());
        await page.goto(APP_ROUTES.exercise(LOCK.id));
        const error = tid(page, ERROR.root);
        await expect(error).toContainText(/couldn.t be loaded/i);
        await error.getByRole("link", { name: new RegExp(LOCK.unitName) }).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(LOCK.unit)}$`));
    });
});
