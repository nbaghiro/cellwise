import type { Page } from "@playwright/test";
import { SHELL } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    expect,
    freshContext,
    me,
    openAccountMenu,
    signInAs,
    authForm,
    surface,
    test,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-GOOGLE. The Google stand-in is a page the API serves in
// place of Google's consent screen: an Email and a Name field, then Approve or Cancel.

async function throughGoogle(
    page: Page,
    email: string,
    name: string,
    choice: "Approve" | "Cancel",
) {
    await page.goto(APP_ROUTES.signIn);
    await authForm(page).google.click();
    await expect(page.getByRole("button", { name: "Approve" })).toBeVisible();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Name").fill(name);
    await page.getByRole("button", { name: choice }).click();
}

surface("ACCT-GOOGLE", () => {
    test.use({ account: null });

    test("ACCT-GOOGLE-01 approving at Google signs in with the Google name", async ({ page }) => {
        const passed: string[] = [];
        page.on("framenavigated", (frame) => {
            if (frame === page.mainFrame()) passed.push(new URL(frame.url()).pathname);
        });
        await throughGoogle(page, testEmail(test.info()), "Grace Hopper", "Approve");
        await expect(page).toHaveURL(/\/$/);
        expect(passed).toContain(APP_ROUTES.googleReturn);
        await expect(tid(page, SHELL.accountButton)).toContainText("GH");
        const menu = await openAccountMenu(page);
        await expect(menu).toContainText("Grace Hopper");
        expect((await me(page.request)).name).toBe("Grace Hopper");
    });

    test("ACCT-GOOGLE-02 cancelling at Google returns to sign-in with a message", async ({
        page,
    }) => {
        await throughGoogle(page, testEmail(test.info()), "Grace Hopper", "Cancel");
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.signIn}(\\?.*)?$`));
        await expect(authForm(page).error).toContainText("Google sign-in was cancelled.");
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });

    test("ACCT-GOOGLE-03 a Google email that matches an email account signs into it", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        const account = await signInAs(setup, email, {
            password: "correct horse 9",
            name: "Ada Lovelace",
        });
        await setup.dispose();

        await throughGoogle(page, email, "Ada L", "Approve");
        await expect(tid(page, SHELL.accountButton)).toBeVisible();
        const signedIn = await me(page.request);
        expect(signedIn.id).toBe(account.id);
        expect(signedIn.email).toBe(email);
    });

    test("ACCT-GOOGLE-04 a callback this browser didn't start doesn't sign in", async ({
        page,
    }) => {
        // As a link someone else sent, carrying a token for their own account.
        await page.goto("/api/v1/auth/google/callback?token=someone-elses&return=/");
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.signIn}\\?google=failed$`));
        await expect(authForm(page).error).toContainText(
            "Google sign-in didn't finish. Try again.",
        );
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
    });
});
