import type { Page } from "@playwright/test";
import { ACCOUNT, ATTR, COURSE, PLAYER, SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    APP_ROUTES,
    expect,
    item,
    pending,
    screenHeading,
    shellScreen,
    SITE_ROUTES,
    surface,
    test,
    tid,
} from "../../src/support";
import { STILL } from "../site/site";

// Ids from .docs/e2e-surfaces.md, X-SITE-TO-APP. Runs in the cross project: the site, the app
// and the API on their dev servers.

const site = (path: string) => new URL(path, URLS.site).href;
const app = (path: string) => new URL(path, URLS.web).href;

async function expectLibrary(page: Page): Promise<void> {
    await expect(page).toHaveURL(app(APP_ROUTES.library));
    await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
    await expect(screenHeading(page)).toBeVisible();
}

surface("X-SITE-TO-APP", () => {
    test.use(STILL);

    test("X-SITE-TO-APP-01 Start for free in the nav and the closing band opens the library", async ({
        page,
    }) => {
        pending("APP-LIBRARY");
        await page.goto(site(SITE_ROUTES.home));
        await tid(tid(page, SITE.nav), SITE.start).click();
        await expectLibrary(page);

        await page.goto(site(SITE_ROUTES.home));
        await tid(page, SITE.closeStart).click();
        await expectLibrary(page);
    });

    test("X-SITE-TO-APP-02 Log in opens the app's sign-in", async ({ page }) => {
        pending("ACCT-SIGNIN");
        await page.goto(site(SITE_ROUTES.home));
        await tid(tid(page, SITE.nav), SITE.logIn).click();
        await expect(page).toHaveURL(app(APP_ROUTES.signIn));
        await expect(tid(page, ACCOUNT.signIn)).toBeVisible();
    });

    test("X-SITE-TO-APP-03 a footer course link opens that course in the app", async ({ page }) => {
        pending("APP-COURSE");
        await page.goto(site(SITE_ROUTES.home));
        const courses = item(page, SITE.footerColumn, ATTR.value, "courses");
        const link = courses.getByRole("link", { name: "Excel starter" });
        await link.click();
        await expect(page).toHaveURL(app(APP_ROUTES.course("starter")));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "course");
        await expect(tid(page, COURSE.heading)).toHaveText("Excel starter");
    });

    test("X-SITE-TO-APP-04 an exercise on a unit page opens it in the app", async ({ page }) => {
        pending("SITE-UNITPAGE", "APP-EXERCISE");
        await page.goto(site(SITE_ROUTES.unit("formulas")));
        const row = tid(tid(page, SITE.unitPage), SITE.unitPageExercise).first();
        const id = (await row.getAttribute(ATTR.exercise)) ?? "";
        const title = (await row.getByRole("link").first().innerText()).trim();
        expect(id).toMatch(/^formulas\/[a-z0-9-]+$/);
        await row.getByRole("link").first().click();
        await expect(page).toHaveURL(app(APP_ROUTES.exercise(id)));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "exercise");
        await expect(tid(page, PLAYER.title)).toHaveText(title);
    });
});
