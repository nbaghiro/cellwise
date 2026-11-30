import type { Page } from "@playwright/test";
import { AUTH, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    authForm,
    expect,
    expectAuthPage,
    PICKER_ACCOUNTS,
    pickerAccountFor,
    requireStandIns,
    signInAs,
    surface,
    tabFromTo,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, AUTH-PICKER. The e2e web server lists PICKER_ACCOUNTS in
// VITE_DEMO_ACCOUNTS. (desktop): the picker opens from a keyboard shortcut. AUTH-PICKER-06 runs
// against the production build, in tests/web-build.

const picker = (page: Page) => tid(page, AUTH.accountPicker);
const items = (page: Page) => tid(page, AUTH.accountPickerItem);

async function openPicker(page: Page): Promise<void> {
    await expect(authForm(page).form).toBeVisible();
    await page.keyboard.press("ControlOrMeta+Shift+KeyD");
    await expect(picker(page)).toBeVisible();
}

/** Moves focus down the list to this project's account, as a keyboard would. */
async function focusOwn(page: Page, project: string): Promise<void> {
    const own = items(page).filter({ hasText: pickerAccountFor(project).email });
    await tabFromTo(page, items(page).first(), own, PICKER_ACCOUNTS.length);
    await expect(own).toBeFocused();
}

surface("AUTH-PICKER", () => {
    test.use({ account: null });
    test.beforeEach(({ isMobile }) => {
        test.skip(isMobile, "Desktop only");
    });

    test("AUTH-PICKER-01 the shortcut opens the list of accounts", async ({ page }) => {
        await page.goto(APP_ROUTES.signIn);
        await openPicker(page);
        await expect(picker(page)).toHaveJSProperty("open", true);
        await expect(items(page)).toHaveCount(PICKER_ACCOUNTS.length);
        for (const [i, account] of PICKER_ACCOUNTS.entries()) {
            await expect(items(page).nth(i)).toContainText(account.label);
            await expect(items(page).nth(i)).toContainText(account.email);
        }
        await expect(items(page).first()).toBeFocused();
    });

    test("AUTH-PICKER-02 choosing an account fills the form and sends nothing", async ({
        page,
    }, info) => {
        const sent: string[] = [];
        page.on("request", (req) => {
            if (req.url().includes("/api/v1/auth/sign-in")) sent.push(req.url());
        });
        await page.goto(APP_ROUTES.signIn);
        await openPicker(page);
        await focusOwn(page, info.project.name);
        await page.keyboard.press("Enter");
        await expect(picker(page)).toHaveCount(0);
        const form = authForm(page);
        const account = pickerAccountFor(info.project.name);
        await expect(form.email).toHaveValue(account.email);
        await expect(form.password).toHaveValue(account.password);
        await expect(form.submit).toBeFocused();
        await expectAuthPage(page, "sign-in");
        expect(sent).toEqual([]);
    });

    test("AUTH-PICKER-03 Sign in after picking signs in the regular way", async ({
        page,
    }, info) => {
        requireStandIns();
        const account = pickerAccountFor(info.project.name);
        await signInAs(page.context().request, account.email, {
            name: "Picker Test",
            password: account.password,
        });
        await page.context().clearCookies();
        await page.goto(APP_ROUTES.signIn);
        await openPicker(page);
        await focusOwn(page, info.project.name);
        await page.keyboard.press("Enter");
        await expect(authForm(page).submit).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(tid(page, SHELL.root)).toBeVisible();
        await expect(tid(page, SHELL.accountButton)).toContainText("PT");
    });

    test("AUTH-PICKER-04 Escape closes the picker and leaves the form empty", async ({ page }) => {
        await page.goto(APP_ROUTES.signIn);
        await openPicker(page);
        await page.keyboard.press("Escape");
        await expect(picker(page)).toHaveCount(0);
        await expect(authForm(page).email).toHaveValue("");
        await expect(authForm(page).password).toHaveValue("");
    });

    test("AUTH-PICKER-05 picking on sign-up goes to sign-in with the form filled", async ({
        page,
    }, info) => {
        await page.goto(`${APP_ROUTES.signUp}?return=/badges`);
        await openPicker(page);
        await focusOwn(page, info.project.name);
        await page.keyboard.press("Enter");
        await expectAuthPage(page, "sign-in");
        await expect(page).toHaveURL(/\/sign-in\?return=%2Fbadges$|\/sign-in\?return=\/badges$/);
        await expect(authForm(page).email).toHaveValue(pickerAccountFor(info.project.name).email);
        await expect(authForm(page).password).not.toHaveValue("");
    });
});
