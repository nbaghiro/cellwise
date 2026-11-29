import type { APIRequest, BrowserContext, Locator, Page, TestInfo } from "@playwright/test";
import { URLS } from "../../urls";
import { ATTR, AUTH, DONE, FMT, PLAYER, SHELL } from "../contract/testids";
import { expect } from "./fixtures";
import { SheetGrid } from "./grid";
import { FIXED_NOW } from "./progress";
import { API_ROUTES, APP_ROUTES } from "./routes";
import { freshContext, signInAs, TEST_HEADERS, testEmail } from "./stand-ins";
import type { AccountOptions, Me } from "./stand-ins";
import { item, tid } from "./testid";

// Page-side helpers for the account, billing and platform journeys in the web project.

/**
 * Moves the API's clock for every request this browser context sends, through the stand-in
 * header, and the browser's clock with it. Trial, lapse and session journeys use it.
 */
export async function setServerTime(page: Page, at: Date): Promise<void> {
    await page.context().setExtraHTTPHeaders({ [TEST_HEADERS.now]: at.toISOString() });
}

export async function moveClocks(page: Page, at: Date): Promise<void> {
    await setServerTime(page, at);
    await page.clock.setSystemTime(at);
}

/** Signs the browser context in through the stand-in, on the fixed server clock. */
export async function signIn(
    page: Page,
    info: TestInfo,
    options: AccountOptions & { tag?: string } = {},
): Promise<Me> {
    const { tag = "", ...account } = options;
    await setServerTime(page, FIXED_NOW);
    return signInAs(page.request, testEmail(info, tag), account);
}

/** Makes sure no account has this email, so a journey can sign up with it on every run. */
export async function forgetAccount(
    playwright: { request: APIRequest },
    info: TestInfo,
    email: string,
): Promise<void> {
    const setup = await freshContext(playwright, info);
    await signInAs(setup, email);
    expect((await setup.delete(API_ROUTES.me)).status()).toBe(204);
    await setup.dispose();
}

/** Creates an account with a password from a separate context, leaving the browser signed out. */
export async function accountWithPassword(
    playwright: { request: APIRequest },
    info: TestInfo,
    email: string,
    options: AccountOptions = {},
): Promise<Me> {
    const setup = await freshContext(playwright, info);
    const account = await signInAs(setup, email, { password: "correct horse 9", ...options });
    await setup.dispose();
    return account;
}

export async function openAccountMenu(page: Page): Promise<Locator> {
    await tid(page, SHELL.accountButton).click();
    const menu = tid(page, SHELL.accountMenu);
    await expect(menu).toBeVisible();
    return menu;
}

export async function signOutFromMenu(page: Page): Promise<void> {
    const menu = await openAccountMenu(page);
    await tid(menu, SHELL.menuSignOut).click();
    await expect(menu).toBeHidden();
}

/** Makes every API request fail at the network, as when the API is down or unreachable. */
export async function blockApi(target: Page | BrowserContext): Promise<void> {
    await target.route("**/api/**", (route) => route.abort("connectionrefused"));
}

export async function unblockApi(target: Page | BrowserContext): Promise<void> {
    await target.unroute("**/api/**");
}

/** The badge count in the top bar as a number. */
export async function badgeTotal(page: Page): Promise<number> {
    const text = await tid(page, SHELL.badgeCount).innerText();
    return Number(/(\d+)/.exec(text)?.[1] ?? Number.NaN);
}

export async function expectBadgeCount(page: Page, count: number): Promise<void> {
    const label = count === 1 ? "1 badge" : `${String(count)} badges`;
    await expect(tid(page, SHELL.badgeCount)).toHaveText(label);
}

/** The fields and links on whichever auth page is open. */
export function authForm(page: Page) {
    const root = tid(page, AUTH.root);
    return {
        root,
        band: tid(root, AUTH.band),
        brand: tid(root, AUTH.brand),
        backToSite: tid(root, AUTH.backToSite),
        form: tid(root, AUTH.form),
        google: tid(root, AUTH.google),
        name: tid(root, AUTH.name),
        email: tid(root, AUTH.email),
        password: tid(root, AUTH.password),
        showPassword: tid(root, AUTH.showPassword),
        code: tid(root, AUTH.code),
        submit: tid(root, AUTH.submit),
        error: tid(root, AUTH.error),
        note: tid(root, AUTH.note),
        fieldError: (field: string) => item(root, AUTH.fieldError, ATTR.field, field),
        toSignUp: tid(root, AUTH.toSignUp),
        toSignIn: tid(root, AUTH.toSignIn),
        forgot: tid(root, AUTH.forgot),
        resend: tid(root, AUTH.resend),
    };
}

/** Waits for an auth page by its screen: sign-in, sign-up, verify, forgot, reset or google. */
export async function expectAuthPage(page: Page, screen: string): Promise<void> {
    await expect(tid(page, AUTH.root)).toHaveAttribute(ATTR.screen, screen);
}

/** Fills the sign-up page, then the code step with the stand-in code. Starts on /sign-up. */
export async function signUpInForm(
    page: Page,
    email: string,
    password = "correct horse 9",
    name = "Ada Lovelace",
): Promise<void> {
    const form = authForm(page);
    await expectAuthPage(page, "sign-up");
    await form.name.fill(name);
    await form.email.fill(email);
    await form.password.fill(password);
    await form.submit.click();
    await expectAuthPage(page, "verify");
    await form.code.fill("000000");
    await form.submit.click();
}

/** Fills the sign-in page with an email and password. Starts on /sign-in. */
export async function signInInForm(page: Page, email: string, password: string): Promise<void> {
    const form = authForm(page);
    await expectAuthPage(page, "sign-in");
    await form.email.fill(email);
    await form.password.fill(password);
    await form.submit.click();
}

/** Signs the context out on the server, as a visitor who has never signed in. */
export async function signOutContext(page: Page): Promise<void> {
    await page.request.post("/api/v1/auth/sign-out", { failOnStatusCode: false });
}

/**
 * Plays formulas/lock-it-with-dollar to the end through the exercise page, with the cells and the
 * answer from its reference (.scratchpad/simple/lt-learn.js, LA_LOCK_STEPS): a subtotal, the
 * subtotals for every row, the predict step, the tax against $G$1 and the total. Starts on the
 * exercise page and ends on the completion moment.
 */
export async function playLockIt(page: Page): Promise<void> {
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    const primary = tid(page, PLAYER.primary);
    const pass = async (label: RegExp) => {
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(primary).toHaveText(label);
        await primary.click();
    };
    await expect(tid(page, PLAYER.root)).toBeVisible();

    await grid.enter("D2", "=B2*C2");
    await pass(/Continue/);

    for (const r of [3, 4, 5, 6]) await grid.enter(`D${String(r)}`, `=B${String(r)}*C${String(r)}`);
    await pass(/Continue/);

    // E2 holds =D2*G1 filled down to E4: the formula in E4 is =D4*G3, option 1.
    await item(page, FMT.predict.option, ATTR.option, "1").click();
    if ((await primary.innerText()).trim() === "Check") await primary.click();
    await pass(/Continue/);

    for (const r of [2, 3, 4, 5, 6]) await grid.enter(`E${String(r)}`, `=D${String(r)}*$G$1`);
    await pass(/Continue/);

    await grid.enter("E7", "=SUM(E2:E6)");
    await pass(/Finish/);
    await expect(tid(page, DONE.root)).toBeVisible();
}

/** Opens Lock it with $ and plays it through to the completion moment. */
export async function finishLockIt(page: Page): Promise<void> {
    await page.goto(APP_ROUTES.exercise("formulas/lock-it-with-dollar"));
    await playLockIt(page);
}

/**
 * Answers requests to the marketing site with a small page, for web journeys that leave for it
 * (the auth pages' logo, Back to the site, sign-out) without the site's server running.
 */
export async function stubSite(page: Page): Promise<void> {
    const origin = new URL(URLS.site).origin;
    await page.route(`${origin}/**`, (route) =>
        route.fulfill({
            contentType: "text/html",
            body: "<!doctype html><title>Cellwise site</title><h1>Cellwise</h1>",
        }),
    );
}

/** True when the page shows the marketing site's home page. */
export async function expectOnSite(page: Page): Promise<void> {
    await expect(page).toHaveURL(new RegExp(`^${new URL(URLS.site).origin}/?$`));
}
