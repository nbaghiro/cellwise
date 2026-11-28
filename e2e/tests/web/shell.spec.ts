import { NOTFOUND, SHELL } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, pending, test, tid } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-SHELL.

const UNIT = "formulas";
const EXERCISE = "formulas/lock-it-with-dollar";

const rail = (page: Page) => tid(page, SHELL.rail);
const railTab = (page: Page, screen: string) => item(page, SHELL.railTab, "data-screen", screen);
const screen = (page: Page) => tid(page, SHELL.screen);

test.describe("APP-SHELL Top bar, location box, badge count, account menu, icon rail", () => {
    pending("APP-SHELL");

    test("APP-SHELL-01 the top bar and rail carry the brand, location, badges and tabs", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        await expect(page).toHaveTitle(/Cellwise/);
        const topbar = tid(page, SHELL.topbar);
        const brand = tid(topbar, SHELL.brand);
        await expect(brand).toContainText("Cellwise");
        await expect(brand.locator("svg")).toBeVisible();
        await expect(tid(topbar, SHELL.badgeCount)).toBeVisible();
        await expect(tid(topbar, SHELL.accountButton)).toBeVisible();
        await expect(tid(topbar, SHELL.location)).toBeAttached();
        for (const [id, label] of [
            ["library", "Library"],
            ["badges", "Badges"],
            ["reference", "Reference"],
        ] as const) {
            const tab = railTab(page, id);
            await expect(tab).toContainText(label);
            await expect(tab.locator("svg")).toBeVisible();
        }
    });

    test("APP-SHELL-02 the name box and formula text describe the screen", async ({
        page,
        isMobile,
    }) => {
        test.skip(isMobile, "The location box is hidden at phone width");
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.nameBox)).toHaveText("Library!A1");
        await expect(tid(page, SHELL.formulaText)).toHaveText(/^=\w+\(/);
    });

    test("APP-SHELL-03 each rail tab opens its screen and marks itself current", async ({
        page,
        isMobile,
    }) => {
        await page.goto(APP_ROUTES.library);
        for (const [id, name] of [
            ["badges", "Badges!A1"],
            ["reference", "Reference!A1"],
            ["library", "Library!A1"],
        ] as const) {
            await railTab(page, id).click();
            await expect(screen(page)).toHaveAttribute("data-screen", id);
            await expect(railTab(page, id)).toHaveAttribute("data-state", "on");
            await expect(railTab(page, id)).toHaveAttribute("aria-current", "page");
            await expect(
                page.locator(`[data-testid="${SHELL.railTab}"][data-state="on"]`),
            ).toHaveCount(1);
            if (!isMobile) await expect(tid(page, SHELL.nameBox)).toHaveText(name);
        }
    });

    test("APP-SHELL-04 Library stays highlighted under a unit and a course", async ({ page }) => {
        await page.goto(APP_ROUTES.unit(UNIT));
        await expect(screen(page)).toHaveAttribute("data-screen", "unit");
        await expect(railTab(page, "library")).toHaveAttribute("data-state", "on");
        await page.goto(APP_ROUTES.course("starter"));
        await expect(screen(page)).toHaveAttribute("data-screen", "course");
        await expect(railTab(page, "library")).toHaveAttribute("data-state", "on");
    });

    test("APP-SHELL-05 the badge count opens Badges", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.badgeCount).click();
        await expect(page).toHaveURL(/\/badges$/);
        await expect(screen(page)).toHaveAttribute("data-screen", "badges");
    });

    test("APP-SHELL-06 the brand opens Library", async ({ page }) => {
        await page.goto(APP_ROUTES.badges);
        await tid(page, SHELL.brand).click();
        await expect(screen(page)).toHaveAttribute("data-screen", "library");
        await expect(page).toHaveURL(/\/$/);
    });

    test("APP-SHELL-07 the account menu opens and closes on an outside click", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        const button = tid(page, SHELL.accountButton);
        const menu = tid(page, SHELL.accountMenu);
        await expect(menu).toBeHidden();
        await button.click();
        await expect(menu).toBeVisible();
        await expect(button).toHaveAttribute("aria-expanded", "true");
        await expect(tid(menu, SHELL.menuProfile)).toContainText("Profile and settings");
        await screen(page).click({ position: { x: 5, y: 5 } });
        await expect(menu).toBeHidden();
    });

    test("APP-SHELL-07b the profile item opens the profile", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        await tid(page, SHELL.menuProfile).click();
        await expect(screen(page)).toHaveAttribute("data-screen", "profile");
        await expect(tid(page, SHELL.accountMenu)).toBeHidden();
    });

    test("APP-SHELL-08 Escape closes the menu and returns focus", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        const button = tid(page, SHELL.accountButton);
        await button.click();
        await expect(tid(page, SHELL.accountMenu)).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(tid(page, SHELL.accountMenu)).toBeHidden();
        await expect(button).toBeFocused();
    });

    test("APP-SHELL-09 an exercise hides the rail and keeps the top bar", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await expect(rail(page)).toBeVisible();
        await page.goto(APP_ROUTES.exercise(EXERCISE));
        await expect(screen(page)).toHaveAttribute("data-screen", "exercise");
        await expect(rail(page)).toBeHidden();
        await expect(tid(page, SHELL.topbar)).toBeVisible();
    });

    test("APP-SHELL-10 a fresh learner has no badges", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.badgeCount)).toHaveText("0 badges");
    });

    test("APP-SHELL-11 the count follows seeded and new badges", ({ page }) => {
        pending("APP-PROGRESS", "APP-DONE");
        expect(page).toBeTruthy();
    });

    test("APP-SHELL-12 Tab reveals the skip link, which moves focus to the content", async ({
        page,
        browserName,
    }) => {
        await page.goto(APP_ROUTES.badges);
        // Safari moves to links with Option+Tab unless the user turns on full keyboard access.
        await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
        const skip = tid(page, SHELL.skipLink);
        await expect(skip).toBeFocused();
        await expect(skip).toBeInViewport();
        await page.keyboard.press("Enter");
        const focusedInScreen = await screen(page).evaluate((el) =>
            el.contains(document.activeElement),
        );
        expect(focusedInScreen).toBe(true);
    });
});

test.describe("APP-ROUTES Client routes, deep links, history and the title per screen", () => {
    pending("APP-ROUTES");

    const PATHS: readonly [string, string][] = [
        [APP_ROUTES.library, "library"],
        [APP_ROUTES.course("starter"), "course"],
        [APP_ROUTES.unit(UNIT), "unit"],
        [APP_ROUTES.exercise(EXERCISE), "exercise"],
        [APP_ROUTES.badges, "badges"],
        [APP_ROUTES.reference, "reference"],
        [APP_ROUTES.referenceFn("SUMIFS"), "reference"],
        [APP_ROUTES.profile, "profile"],
    ];

    test("APP-ROUTES-01 every path opens its screen directly", async ({ page }) => {
        for (const [path, id] of PATHS) {
            const res = await page.goto(path);
            expect(res?.status(), path).toBe(200);
            await expect(screen(page), path).toHaveAttribute("data-screen", id);
        }
    });

    test("APP-ROUTES-02 Back and Forward walk the history", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await railTab(page, "badges").click();
        await expect(screen(page)).toHaveAttribute("data-screen", "badges");
        await railTab(page, "reference").click();
        await expect(screen(page)).toHaveAttribute("data-screen", "reference");
        await page.goBack();
        await expect(screen(page)).toHaveAttribute("data-screen", "badges");
        await page.goBack();
        await expect(screen(page)).toHaveAttribute("data-screen", "library");
        await page.goForward();
        await expect(screen(page)).toHaveAttribute("data-screen", "badges");
    });

    test("APP-ROUTES-03 a reload keeps the screen", async ({ page }) => {
        await page.goto(APP_ROUTES.unit(UNIT));
        await page.reload();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(UNIT)}$`));
        await expect(screen(page)).toHaveAttribute("data-screen", "unit");
    });

    test("APP-ROUTES-04 each screen sets its title", async ({ page }) => {
        for (const [path, title] of [
            [APP_ROUTES.library, "Library · Cellwise"],
            [APP_ROUTES.badges, "Badges · Cellwise"],
            [APP_ROUTES.reference, "Reference · Cellwise"],
        ] as const) {
            await page.goto(path);
            await expect(page).toHaveTitle(title);
        }
    });

    test("APP-ROUTES-04b an exercise is titled with its own name", ({ page }) => {
        pending("APP-EXERCISE");
        expect(page).toBeTruthy();
    });

    test("APP-ROUTES-05 a new screen starts at the top with focus on its heading", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        await railTab(page, "badges").click();
        await expect(screen(page)).toHaveAttribute("data-screen", "badges");
        await expect(screen(page).getByRole("heading", { level: 1 })).toBeFocused();
        expect(await screen(page).evaluate((el) => el.scrollTop)).toBe(0);
    });

    test("APP-ROUTES-06 an exercise link opens straight away, closing to its unit", ({ page }) => {
        pending("APP-EXERCISE");
        expect(page).toBeTruthy();
    });

    test("APP-ROUTES-07 trailing slashes and upper-case slugs resolve to the canonical path", async ({
        page,
    }) => {
        await page.goto("/unit/Formulas/");
        await expect(page).toHaveURL(/\/unit\/formulas$/);
        await expect(screen(page)).toHaveAttribute("data-screen", "unit");
        await page.goto("/badges/");
        await expect(page).toHaveURL(/\/badges$/);
        await expect(screen(page)).toHaveAttribute("data-screen", "badges");
    });

    test("an unknown path shows the not-found screen inside the shell", async ({ page }) => {
        await page.goto("/no-such-screen");
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
        await expect(tid(page, SHELL.topbar)).toBeVisible();
        await tid(page, NOTFOUND.home).click();
        await expect(screen(page)).toHaveAttribute("data-screen", "library");
    });
});
