import { SHELL } from "../../src/contract/testids";
import {
    accountWithPassword,
    APP_ROUTES,
    authForm,
    expect,
    expectAuthPage,
    IDS,
    openAccountMenu,
    signIn,
    signInInForm,
    surface,
    test,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-SIGNIN. Runs with the auth stand-in, starting signed out.

const password = "correct horse 9";

surface("ACCT-SIGNIN", () => {
    test.use({ account: null });

    test("ACCT-SIGNIN-01 signing in with email and password opens the library", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email, { name: "Ada Lovelace" });
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.screen)).toHaveAttribute("data-screen", "library");
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");
    });

    test("ACCT-SIGNIN-02 the sign-in page offers Google, email and a way to sign up", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await expectAuthPage(page, "sign-in");
        await expect(page).toHaveTitle("Sign in · Cellwise");
        await expect(form.google).toHaveText(/Continue with Google/);
        await expect(form.email).toHaveAttribute("type", "email");
        await expect(page.getByLabel("Email")).toBeVisible();
        await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
        await expect(form.toSignUp).toHaveText("Create an account");
        await expect(form.root).not.toContainText(/this browser/i);
    });

    test("ACCT-SIGNIN-03 signed in, the sign-in page goes to the library", async ({ page }) => {
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.signIn);
        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.screen)).toHaveAttribute("data-screen", "library");
        await expect(authForm(page).root).toHaveCount(0);
    });

    test("ACCT-SIGNIN-04 signing in from an exercise returns to it", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email);
        const exercise = APP_ROUTES.exercise(IDS.firstOfUnit);
        await page.goto(exercise);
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
