import { ERROR, PLAYER, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    catchSentry,
    expect,
    IDS,
    SheetGrid,
    signIn,
    surface,
    test,
    THROW_MESSAGE,
    throwInScreen,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, OBS-ERRORS. Errors are thrown on purpose through the dev and test
// hook, and a format's chunk is blocked to stand in for a deploy mid-session.

// An array option is passed as [value, options], or Playwright reads the second entry as options.
test.use({
    allowedErrors: [
        [
            THROW_MESSAGE,
            // The blocked chunk in OBS-ERRORS-04.
            /dynamically imported module|Importing a module script failed|error loading dynamically/i,
            /net::ERR_FAILED|Failed to load resource/,
        ],
        { scope: "test" },
    ],
});

// The guided format's code, as the dev server and the production build name it.
const GUIDED_CHUNK = /\/(formats\/guided[^/]*|guided-[\w-]+\.js)(\?.*)?$/;

surface("OBS-ERRORS", () => {
    test("OBS-ERRORS-01 a screen that throws shows the error screen and reports it", async ({
        page,
    }) => {
        const events = await catchSentry(page);
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.screen)).toBeVisible();
        await throwInScreen(page);

        const screen = tid(page, ERROR.root);
        await expect(screen).toBeVisible();
        await expect(screen).toContainText("Something went wrong on this screen");
        await expect(tid(screen, ERROR.retry)).toHaveText(/Try again/);
        await expect(tid(page, SHELL.topbar)).toBeVisible();

        await expect.poll(() => events.length).toBe(1);
        const [event] = events;
        expect(event?.release).toMatch(/\S/);
        expect(JSON.stringify(event)).toContain(THROW_MESSAGE);
        expect(event?.tags?.["route"] ?? event?.transaction ?? event?.request?.url).toMatch(/\/$/);
    });

    test("OBS-ERRORS-02 Try again renders the screen again", async ({ page }) => {
        await catchSentry(page);
        await page.goto(APP_ROUTES.library);
        await throwInScreen(page);
        await tid(page, ERROR.retry).click();
        await expect(tid(page, ERROR.root)).toHaveCount(0);
        await expect(tid(page, SHELL.screen).getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page).toHaveURL(/\/$/);
    });

    test("OBS-ERRORS-03 error events carry no cell contents, answers or email", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { plan: "pro" });
        const events = await catchSentry(page);
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.enter("D2", "=B2*C2");
        await grid.enter("A8", "Bonus for Ada");

        await throwInScreen(page);
        await expect(tid(page, ERROR.root)).toBeVisible();
        await expect.poll(() => events.length).toBe(1);
        const text = JSON.stringify(events);
        for (const secret of [user.email, "Bonus for Ada", "=B2*C2", "Ada Lovelace"]) {
            expect(
                text,
                "the event leaves out what the learner typed and who they are",
            ).not.toContain(secret);
        }
    });

    test("OBS-ERRORS-04 a missing format chunk shows the error screen with Reload", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "pro" });
        await catchSentry(page);
        await page.route(GUIDED_CHUNK, (route) => route.abort("failed"));
        await page.goto(APP_ROUTES.exercise(IDS.pro));

        const screen = tid(page, ERROR.root);
        await expect(screen).toBeVisible();
        await expect(screen).toContainText(/updated|connection/i);
        const reload = screen.getByRole("button", { name: "Reload" });
        await expect(reload).toBeVisible();

        await page.unroute(GUIDED_CHUNK);
        await reload.click();
        await expect(tid(page, ERROR.root)).toHaveCount(0);
        await new SheetGrid(tid(page, PLAYER.stage)).ready();
    });
});
