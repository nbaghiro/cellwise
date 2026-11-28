import { SHELL } from "../../src/contract/testids";
import { APP_ROUTES, expect, surface, test, tid } from "../../src/support";
import { freshContext, IDS, signInAs, testEmail } from "../api/api-stand-ins";
import { openAccountMenu, signIn, signInForm, signInInForm } from "./acct-helpers";

// Ids from .docs/e2e-surfaces.md, ACCT-SIGNIN. Runs with the auth stand-in.

surface("ACCT-SIGNIN", () => {
    test("ACCT-SIGNIN-01 signed out, the account menu offers Sign in", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        const menu = await openAccountMenu(page);
        await expect(tid(menu, SHELL.menuSignIn)).toHaveText(/Sign in/);
        await expect(tid(menu, SHELL.menuProfile)).toHaveText(/Profile and settings/);
        await expect(tid(menu, SHELL.menuSignOut)).toHaveCount(0);
        await tid(menu, SHELL.menuSignIn).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.signIn}$`));
    });

    test("ACCT-SIGNIN-02 the sign-in screen offers Google, email and keeps progress", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.signIn);
        const form = signInForm(page);
        await expect(form.root).toBeVisible();
        await expect(page).toHaveTitle("Sign in · Cellwise");
        await expect(form.google).toHaveText(/Continue with Google/);
        await expect(form.email).toBeVisible();
        await expect(form.email).toHaveAttribute("type", "email");
        await expect(form.root).toContainText(/progress in this browser .*kept/i);
    });

    test("ACCT-SIGNIN-03 signed in, the sign-in screen goes to the library", async ({ page }) => {
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.signIn);
        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.screen)).toHaveAttribute("data-screen", "library");
        await expect(signInForm(page).root).toHaveCount(0);
    });

    test("ACCT-SIGNIN-04 signing in from an exercise returns to it", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        const password = "correct horse 9";
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password });
        await setup.dispose();

        const exercise = APP_ROUTES.exercise(IDS.firstOfUnit);
        await page.goto(exercise);
        const menu = await openAccountMenu(page);
        await tid(menu, SHELL.menuSignIn).click();
        await signInInForm(page, email, password);
        await expect(page).toHaveURL(new RegExp(`${exercise}$`));
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");
    });

    test("ACCT-SIGNIN-05 the signed-in menu header shows the name and initials", async ({
        page,
    }) => {
        const user = await signIn(page, test.info(), { name: "Ada Lovelace" });
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");
        const menu = await openAccountMenu(page);
        const header = menu.locator(":scope > *").first();
        await expect(header).toContainText("Ada Lovelace");
        await expect(header).toContainText(user.email);
        await expect(header).not.toHaveAttribute("role", "menuitem");
    });
});
