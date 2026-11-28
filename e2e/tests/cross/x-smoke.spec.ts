import {
    ACCOUNT,
    ATTR,
    DONE,
    EXTABLE,
    GRID,
    HARNESS,
    NOTFOUND,
    PLAYER,
    SHELL,
} from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    API_ROUTES,
    APP_ROUTES,
    expect,
    SheetGrid,
    shellScreen,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-SMOKE. Runs after a deploy, against staging or production:
// set CELLWISE_WEB_URL, CELLWISE_API_URL and CELLWISE_SITE_URL to the deployed services. X-SMOKE-02
// also needs a test account in CELLWISE_SMOKE_EMAIL and CELLWISE_SMOKE_PASSWORD.

const env = process.env;
const deployed = Boolean(
    env["CELLWISE_WEB_URL"] && env["CELLWISE_API_URL"] && env["CELLWISE_SITE_URL"],
);

surface("X-SMOKE", () => {
    test.beforeEach(() => {
        test.skip(!deployed, "Runs against a deployed stack only");
    });

    test("X-SMOKE-01 health, site home, app library and one free exercise all work", async ({
        page,
        request,
    }) => {
        const health = await request.get(new URL(API_ROUTES.health, URLS.api).href);
        expect(health.status()).toBe(200);
        expect(await health.json()).toEqual(expect.objectContaining({ ok: true }));

        await page.goto(URLS.site);
        await expect(page).toHaveTitle(/Cellwise/);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        await page.goto(new URL(APP_ROUTES.library, URLS.web).href);
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");

        // The first exercise of Formulas is free: the subtotal from the site's try-it.
        await page.goto(new URL(APP_ROUTES.unit("formulas"), URLS.web).href);
        await tid(page, EXTABLE.row).first().getByTestId(EXTABLE.action).click();
        await expect(tid(page, PLAYER.title)).toHaveText("Subtotal for one row");
        const sheet = new SheetGrid(tid(page, PLAYER.stage));
        await sheet.enter("D2", "=B2*C2");
        await sheet.expectValue("D2", "$54.00");
        const check = tid(page, PLAYER.primary).filter({ hasText: /^Check$/ });
        if ((await check.count()) > 0) await check.click();
        await expect(tid(page, DONE.root)).toBeVisible();
    });

    test("X-SMOKE-02 a test account signs in and sees its synced badges", async ({ page }) => {
        const email = env["CELLWISE_SMOKE_EMAIL"];
        const password = env["CELLWISE_SMOKE_PASSWORD"];
        test.skip(!email || !password, "No smoke test account configured");
        await page.goto(new URL(APP_ROUTES.signIn, URLS.web).href);
        const form = tid(page, ACCOUNT.signIn);
        await tid(form, ACCOUNT.email).fill(email ?? "");
        await tid(form, ACCOUNT.password).fill(password ?? "");
        await tid(form, ACCOUNT.submit).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
        await expect(tid(page, SHELL.syncStatus)).toBeVisible();
        await expect(tid(page, SHELL.badgeCount)).toHaveText(/^[1-9]\d* badges?$/);
    });

    test("X-SMOKE-03 the dev harness routes show the not-found screen", async ({ page }) => {
        for (const path of [APP_ROUTES.harnessGrid("orders"), APP_ROUTES.harnessFormat("guided")]) {
            await page.goto(new URL(path, URLS.web).href);
            await expect(tid(page, NOTFOUND.root), path).toBeVisible();
            await expect(tid(page, HARNESS.grid), path).toHaveCount(0);
            await expect(tid(page, HARNESS.format), path).toHaveCount(0);
            await expect(tid(page, GRID.root), path).toHaveCount(0);
        }
    });
});
