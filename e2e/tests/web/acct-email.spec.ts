import { SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    AUTH_ROUTES,
    expect,
    forgetAccount,
    freshContext,
    signInAs,
    authForm,
    expectAuthPage,
    signInInForm,
    signUpInForm,
    surface,
    test,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-EMAIL. Runs with the auth stand-in, which accepts the code
// 000000 for every email.

const password = "correct horse 9";

surface("ACCT-EMAIL", () => {
    test.use({ account: null });

    // A wrong code or password is answered 400 or 401, which the browser logs as it should.
    test.use({
        allowedErrors: [/status of 40[01] \([^)]*\) \S+\/api\/v1\/auth\/(verify|sign-in|reset)\b/],
    });
    test("ACCT-EMAIL-01 signing up asks for the code, and 000000 signs in", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);

        await page.goto(APP_ROUTES.signUp);
        await signUpInForm(page, email, password, "Ada Lovelace");
        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(200);
    });

    test("ACCT-EMAIL-02 a wrong code says it didn't match and offers to resend", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        await page.goto(APP_ROUTES.signUp);
        const form = authForm(page);
        await form.name.fill("Ada Lovelace");
        await form.email.fill(email);
        await form.password.fill(password);
        await form.submit.click();
        await expectAuthPage(page, "verify");
        await form.code.fill("123456");
        await form.submit.click();
        await expect(form.fieldError("code")).toContainText(/code didn't match/i);
        await expect(form.code).toHaveAttribute("aria-invalid", "true");
        await expect(form.resend).toHaveText("Send a new code");
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });

    test("ACCT-EMAIL-03 the right password signs in", async ({ page, playwright }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password, name: "Ada Lovelace" });
        await setup.dispose();

        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(page).toHaveURL(/\/$/);
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");
    });

    test("ACCT-EMAIL-04 a wrong password gets the same answer as an unknown email", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password });
        await setup.dispose();

        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await signInInForm(page, email, "not the password");
        await expect(form.error).toContainText(/email or password didn't match/i);
        const wrongPassword = await form.error.innerText();

        await signInInForm(page, testEmail(test.info(), "nobody"), "not the password");
        await expect(form.error).toHaveText(wrongPassword);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });

    test("ACCT-EMAIL-05 a short password shows the minimum length inline", async ({ page }) => {
        await page.goto(APP_ROUTES.signUp);
        const form = authForm(page);
        await form.name.fill("Ada Lovelace");
        await form.email.fill(testEmail(test.info()));
        await form.password.fill("short");
        await form.submit.click();
        await expect(form.fieldError("password")).toHaveText(/at least \d+ characters/);
        await expect(form.code).toHaveCount(0);
    });

    test("ACCT-EMAIL-06 forgot password: a code and a new password sign in", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        const fresh = "a brand new phrase 7";
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password, name: "Ada Lovelace" });
        await setup.post(AUTH_ROUTES.signOut);

        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await form.forgot.click();
        await expectAuthPage(page, "forgot");
        await form.email.fill(email);
        await form.submit.click();
        await expectAuthPage(page, "reset");
        await form.code.fill("000000");
        await form.password.fill(fresh);
        await form.submit.click();
        await expect(tid(page, SHELL.accountButton)).toContainText("AL");

        const old = await setup.post(AUTH_ROUTES.signIn, { data: { email, password } });
        expect(old.status()).toBe(401);
        const now = await setup.post(AUTH_ROUTES.signIn, { data: { email, password: fresh } });
        expect(now.status()).toBe(200);
        await setup.dispose();
    });

    test("ACCT-EMAIL-07 signing up with a taken email goes to sign-in without saying so", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password });
        await setup.dispose();

        await page.goto(APP_ROUTES.signUp);
        const form = authForm(page);
        await form.name.fill("Someone Else");
        await form.email.fill(email);
        await form.password.fill("another phrase 5");
        await form.submit.click();

        await expectAuthPage(page, "sign-in");
        await expect(form.email).toHaveValue(email);
        await expect(form.note).toHaveText("Sign in with your password to continue.");
        await expect(form.name).toHaveCount(0);
        await expect(form.root).not.toContainText(/already|exists|registered|taken/i);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });
});
