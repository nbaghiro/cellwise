import { ATTR, PLAYER, STEPSTRIP } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    item,
    LOCK,
    openExercise,
    passLockStep,
    primary,
    loadCatalog,
    readRaw,
    stepLabel,
    STORAGE,
    surface,
    test,
    tid,
    tabFromTo,
} from "../../src/support";
import type { Os } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-STEPSTRIP. Reference: simple/exvars.js initExC (the
// checklist), shown collapsible in layout B. "Lock it with $" has five steps.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

const OS: Os = "win";
const toggle = (page: Page) => tid(page, STEPSTRIP.toggle);
const stripItem = (page: Page, i: number) => item(page, STEPSTRIP.item, ATTR.step, String(i));

surface("APP-STEPSTRIP", () => {
    test.beforeEach(async ({ setKeyboard }) => {
        await setKeyboard(OS);
    });

    test("APP-STEPSTRIP-01 a one-step exercise has no strip", async ({ page }) => {
        // Only one-step exercises from the exported catalogue, so a phone doesn't open every one.
        const ids = loadCatalog()
            .units.flatMap((u) => u.exercises)
            .filter((e) => e.steps.length === 1)
            .map((e) => e.id);
        let found = "";
        for (const id of ids) {
            await page.goto(APP_ROUTES.exercise(id));
            // A phone shows a desktop-only exercise's notice, with no steps to count.
            const desktopOnly = tid(page, PLAYER.desktopOnly);
            await expect(tid(page, PLAYER.progressStep).first().or(desktopOnly)).toBeAttached();
            if (await desktopOnly.isVisible()) continue;
            if ((await tid(page, PLAYER.progressStep).count()) === 1) {
                found = id;
                break;
            }
        }
        expect(found, "an exercise with a single step").not.toBe("");
        await expect(tid(page, STEPSTRIP.root)).toHaveCount(0);
    });

    test("APP-STEPSTRIP-02 an exercise with several steps shows the strip collapsed", async ({
        page,
    }) => {
        await openExercise(page, LOCK.id);
        const strip = tid(page, STEPSTRIP.root);
        await expect(strip).toBeVisible();
        await expect(strip).toContainText(`Step 1 of ${String(LOCK.steps.length)}`);
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
        await expect(tid(page, STEPSTRIP.item).first()).toBeHidden();
    });

    test("APP-STEPSTRIP-03 expanding lists every step, the first one now", async ({ page }) => {
        await openExercise(page, LOCK.id);
        await toggle(page).click();
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
        const items = tid(page, STEPSTRIP.item);
        await expect(items).toHaveCount(LOCK.steps.length);
        for (const [i, title] of LOCK.steps.entries()) {
            await expect(stripItem(page, i)).toContainText(title);
            await expect(stripItem(page, i)).toHaveAttribute(ATTR.state, i === 0 ? "now" : "todo");
        }
    });

    test("APP-STEPSTRIP-04 a passed step is ticked and the next one is now", async ({ page }) => {
        await openExercise(page, LOCK.id);
        await toggle(page).click();
        await passLockStep(page, 0, OS);
        await primary(page).click();
        await expect(stripItem(page, 0)).toHaveAttribute(ATTR.state, "done");
        await expect(stripItem(page, 0).locator('svg[data-icon="check"]')).toBeVisible();
        await expect(stripItem(page, 1)).toHaveAttribute(ATTR.state, "now");
    });

    test("APP-STEPSTRIP-05 a future step can't be jumped to", async ({ page }) => {
        await openExercise(page, LOCK.id);
        await toggle(page).click();
        await stripItem(page, 3).click();
        await expect(stepLabel(page)).toHaveText(`Step 1 of ${String(LOCK.steps.length)}`);
        await expect(stripItem(page, 3)).toHaveAttribute(ATTR.state, "todo");
        await expect(stripItem(page, 0)).toHaveAttribute(ATTR.state, "now");
    });

    test("APP-STEPSTRIP-06 the open or closed choice is remembered in this browser", async ({
        page,
    }) => {
        await openExercise(page, LOCK.id);
        await toggle(page).click();
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
        await page.reload();
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
        expect(JSON.parse((await readRaw(page, STORAGE.ui)) ?? "{}")).toEqual({
            version: 1,
            stepStrip: "open",
        });
        await toggle(page).click();
        await page.reload();
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
        expect(JSON.parse((await readRaw(page, STORAGE.ui)) ?? "{}")).toEqual({
            version: 1,
            stepStrip: "closed",
        });
    });

    test("APP-STEPSTRIP-07 Enter expands the strip from the keyboard and Space collapses it", async ({
        page,
    }) => {
        await openExercise(page, LOCK.id);
        // Focus opens in the grid, where Tab moves between cells, so start from the close button.
        await tabFromTo(page, tid(page, PLAYER.close), toggle(page));
        await expect(toggle(page)).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press("Space");
        await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
    });
});
