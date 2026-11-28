import type { APIRequest, BrowserContext, Locator, Page, TestInfo } from "@playwright/test";
import { ACCOUNT, ATTR, DONE, FMT, PLAYER, SHELL } from "../contract/testids";
import { expect } from "./fixtures";
import { SheetGrid } from "./grid";
import { FIXED_NOW, STORAGE } from "./progress";
import type { LocalProgress } from "./progress";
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

export async function localProgress(page: Page): Promise<LocalProgress | null> {
    const raw = await page.evaluate((key) => localStorage.getItem(key), STORAGE.progress);
    return raw === null ? null : (JSON.parse(raw) as LocalProgress);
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

/** Sign-in form fields, in email sign-up or sign-in mode. */
export function signInForm(page: Page) {
    const root = tid(page, ACCOUNT.signIn);
    return {
        root,
        google: tid(root, ACCOUNT.google),
        name: tid(root, ACCOUNT.name),
        email: tid(root, ACCOUNT.email),
        password: tid(root, ACCOUNT.password),
        submit: tid(root, ACCOUNT.submit),
        switchMode: tid(root, ACCOUNT.switchMode),
        forgot: tid(root, ACCOUNT.forgot),
        code: tid(root, ACCOUNT.code),
        error: tid(root, ACCOUNT.error),
    };
}

/** Signs up on the sign-in screen with email, password and the stand-in code. */
export async function signUpInForm(
    page: Page,
    email: string,
    password = "correct horse 9",
    name = "Ada Lovelace",
): Promise<void> {
    const form = signInForm(page);
    await expect(form.root).toBeVisible();
    await form.switchMode.click();
    await form.name.fill(name);
    await form.email.fill(email);
    await form.password.fill(password);
    await form.submit.click();
    await expect(form.code).toBeVisible();
    await form.code.fill("000000");
    await form.submit.click();
}

export async function signInInForm(page: Page, email: string, password: string): Promise<void> {
    const form = signInForm(page);
    await expect(form.root).toBeVisible();
    await form.email.fill(email);
    await form.password.fill(password);
    await form.submit.click();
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
