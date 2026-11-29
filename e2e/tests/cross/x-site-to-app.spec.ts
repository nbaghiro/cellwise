import type { Page } from "@playwright/test";
import { ATTR, PLAYER, SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    APP_ROUTES,
    expect,
    expectAuthPage,
    forgetAccount,
    item,
    screenHeading,
    shellScreen,
    signIn,
    signUpInForm,
    SITE_ROUTES,
    STILL,
    requireStandIns,
    surface,
    test,
    testEmail,
    tid,
} from "../../src/support";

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
    test.use({ ...STILL, account: null });

    test("X-SITE-TO-APP-01 Start for free and the Free plan open sign-up, then the library", async ({
        page,
        playwright,
    }, info) => {
        requireStandIns();
        await page.goto(site(SITE_ROUTES.home));
        await tid(tid(page, SITE.nav), SITE.start).click();
        await expect(page).toHaveURL(app(APP_ROUTES.signUp));
        await expectAuthPage(page, "sign-up");

        await page.goto(site(SITE_ROUTES.home));
        await tid(page, SITE.closeStart).click();
        await expect(page).toHaveURL(app(APP_ROUTES.signUp));

        await page.goto(site(SITE_ROUTES.home));
        const free = item(tid(page, SITE.pricing), SITE.plan, ATTR.plan, "free");
        await tid(free, SITE.planCta).click();
        await expect(page).toHaveURL(app(APP_ROUTES.signUp));

        const email = testEmail(info);
        await forgetAccount(playwright, info, email);
        await signUpInForm(page, email);
        await expectLibrary(page);
    });

    test("X-SITE-TO-APP-02 Log in opens the app's sign-in", async ({ page }) => {
        await page.goto(site(SITE_ROUTES.home));
        await tid(tid(page, SITE.nav), SITE.logIn).click();
        await expect(page).toHaveURL(app(APP_ROUTES.signIn));
        await expectAuthPage(page, "sign-in");
    });

    test("X-SITE-TO-APP-03 a footer course link reaches sign-in with that course to return to", async ({
        page,
    }) => {
        await page.goto(site(SITE_ROUTES.home));
        const courses = item(page, SITE.footerColumn, ATTR.value, "courses");
        const link = courses.getByRole("link", { name: "Excel starter" });
        await link.click();
        await expectAuthPage(page, "sign-in");
        expect(new URL(page.url()).searchParams.get("return")).toBe(APP_ROUTES.course("starter"));
    });

    test("X-SITE-TO-APP-04 an exercise on a unit page opens it in the app", async ({ page }) => {
        requireStandIns();
        await signIn(page, test.info());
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
