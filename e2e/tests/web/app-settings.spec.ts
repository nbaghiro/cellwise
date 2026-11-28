import { ATTR, PLAYER, PROFILE, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    item,
    LOCK,
    me,
    openExercise,
    pending,
    readRaw,
    signIn,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Page, Route } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-SETTINGS. Reference: simple/more.js .mo-settings.

const toast = (page: Page) => tid(page, SHELL.toast);
const keyboard = (page: Page, os: string) => item(page, SETTINGS.keyboardOption, ATTR.value, os);

async function rename(page: Page, name: string): Promise<void> {
    const field = tid(page, SETTINGS.name);
    await field.fill(name);
    await field.blur();
}

surface("APP-SETTINGS", () => {
    test("APP-SETTINGS-01 a new name is saved and heads the profile", async ({ page }) => {
        await page.goto(APP_ROUTES.profile);
        await rename(page, "Ada Lovelace");
        await expect(toast(page)).toContainText("Name saved.");
        await expect(tid(page, PROFILE.name)).toHaveText("Ada Lovelace");
    });

    test("APP-SETTINGS-02 an empty name keeps the previous one", async ({ page }) => {
        await page.goto(APP_ROUTES.profile);
        await rename(page, "Ada Lovelace");
        await expect(tid(page, PROFILE.name)).toHaveText("Ada Lovelace");
        await rename(page, "   ");
        await expect(tid(page, PROFILE.name)).toHaveText("Ada Lovelace");
        await expect(tid(page, SETTINGS.name)).toHaveValue("Ada Lovelace");
    });

    test("APP-SETTINGS-03 the weekly email switch flips and saves", async ({ page }) => {
        pending("ACCT-WEEKLY");
        await page.goto(APP_ROUTES.profile);
        const weekly = tid(page, SETTINGS.weekly);
        await expect(weekly).toHaveRole("switch");
        const before = await weekly.getAttribute("aria-checked");
        await weekly.click();
        await expect(weekly).toHaveAttribute("aria-checked", before === "true" ? "false" : "true");
        await expect(toast(page)).toContainText("Saved.");
    });

    test("APP-SETTINGS-04 the public profile switch explains it needs an account", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.profile);
        const toggle = tid(page, SETTINGS.publicProfile);
        await expect(toggle).toHaveRole("switch");
        await expect(toggle).toHaveAttribute("aria-checked", "false");
        await expect(toggle).toHaveAccessibleDescription(/account/i);
        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-checked", "false");
        await expect(tid(page, SETTINGS.root)).toContainText(/account/i);
    });

    test("APP-SETTINGS-05 Windows keys apply everywhere once chosen", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("mac");
        await page.goto(APP_ROUTES.profile);
        await expect(keyboard(page, "mac")).toHaveAttribute(ATTR.state, "on");
        await keyboard(page, "win").click();
        await expect(keyboard(page, "win")).toHaveAttribute(ATTR.state, "on");
        await expect(keyboard(page, "mac")).toHaveAttribute(ATTR.state, "off");
        await openExercise(page, LOCK.id);
        const keys = tid(page, PLAYER.keys);
        await expect(keys).toContainText("F2");
        await expect(keys).not.toContainText("Ctrl+U");
    });

    test("APP-SETTINGS-06 settings survive a reload", async ({ page }) => {
        await page.goto(APP_ROUTES.profile);
        await rename(page, "Ada Lovelace");
        await keyboard(page, "win").click();
        await page.reload();
        await expect(tid(page, PROFILE.name)).toHaveText("Ada Lovelace");
        await expect(keyboard(page, "win")).toHaveAttribute(ATTR.state, "on");
        expect(JSON.parse((await readRaw(page, STORAGE.settings)) ?? "{}")).toMatchObject({
            version: 1,
            keyboard: "win",
        });
    });

    test("APP-SETTINGS-07 signed in, the plan row shows the plan", async ({ page }) => {
        pending("ACCT-EMAIL", "BILL-TRIAL");
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.profile);
        // A new account starts on Free; Trial and Pro are covered by BILL-TRIAL and BILL-PORTAL.
        await expect(tid(page, SETTINGS.plan)).toContainText("Free");
    });

    test("APP-SETTINGS-08 signed in, Sign out and Delete account are there", async ({ page }) => {
        pending("ACCT-EMAIL");
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, SETTINGS.signOut)).toBeVisible();
        await expect(tid(page, SETTINGS.deleteAccount)).toBeVisible();
    });

    test("APP-SETTINGS-09 a slow save doesn't replace a name being typed", async ({ page }) => {
        await signIn(page, test.info(), { keyboard: "windows", name: "Ada Lovelace" });
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, SETTINGS.name)).toHaveValue("Ada Lovelace");
        const held: Route[] = [];
        let open = false;
        await page.route("**/api/v1/me", async (route) => {
            if (route.request().method() !== "PATCH" || open) await route.continue();
            else held.push(route);
        });

        await keyboard(page, "mac").click();
        await expect.poll(() => held.length).toBe(1);
        const field = tid(page, SETTINGS.name);
        await field.fill("Grace Hopper");
        open = true;
        await Promise.all(held.splice(0).map((route) => route.continue()));
        await expect(tid(page, SHELL.syncStatus)).toContainText(/Saved/);
        await expect(field).toHaveValue("Grace Hopper");

        await field.press("Enter");
        await expect
            .poll(async () => {
                const user = await me(page.request);
                return `${user.keyboard} ${user.name}`;
            })
            .toBe("mac Grace Hopper");
        await expect(field).toHaveValue("Grace Hopper");
    });
});
