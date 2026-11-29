import { ATTR, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    badgeLabel,
    earnedBadges,
    emptyProgress,
    expect,
    finishLock,
    isPhone,
    literal,
    LOCK,
    openExercise,
    pending,
    proWhenGated,
    personaProgress,
    rail,
    railTab,
    readCourseMap,
    readOutline,
    screenHeading,
    shellScreen,
    showsFormula,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-SHELL.

const UNIT = LOCK.unit;
const EXERCISE = LOCK.id;

// Each screen's name box and formula. The count after the formula arrives with content.
const LOCATIONS: readonly [path: string, nameBox: string, formula: string][] = [
    [APP_ROUTES.library, "Library!A1", "=COUNTA(exercises)"],
    [APP_ROUTES.course("starter"), "Course!A1", "=COUNTA(units)"],
    [APP_ROUTES.unit(UNIT), "Unit!A1", "=COUNTA(exercises)"],
    [APP_ROUTES.badges, "Badges!A1", '=COUNTIF(badges, "earned")'],
    [APP_ROUTES.reference, "Reference!A1", "=FUNCTIONS()"],
    [APP_ROUTES.profile, "Profile!A1", "=PROFILE()"],
];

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
        if (isPhone(page)) await expect(tid(topbar, SHELL.location)).toBeHidden();
        else await expect(tid(topbar, SHELL.location)).toBeVisible();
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

    test("APP-SHELL-02 the name box and formula text describe each screen", async ({ page }) => {
        test.skip(isPhone(page), "The location box is hidden at phone width");
        for (const [path, name, formula] of LOCATIONS) {
            await page.goto(path);
            await expect(tid(page, SHELL.nameBox), path).toHaveText(name);
            const text = tid(page, SHELL.formulaText);
            if (showsFormula(page)) {
                await expect(text, path).toBeVisible();
                await expect(text, path).toHaveText(new RegExp(`^${literal(formula)}( \\d+)?$`));
            }
        }
    });

    test("APP-SHELL-03 each rail tab opens its screen and marks itself current", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        for (const [id, name] of [
            ["badges", "Badges!A1"],
            ["reference", "Reference!A1"],
            ["library", "Library!A1"],
        ] as const) {
            await railTab(page, id).click();
            await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, id);
            await expect(railTab(page, id)).toHaveAttribute(ATTR.state, "on");
            await expect(railTab(page, id)).toHaveAttribute("aria-current", "page");
            await expect(
                page.locator(`[data-testid="${SHELL.railTab}"][data-state="on"]`),
            ).toHaveCount(1);
            if (!isPhone(page)) await expect(tid(page, SHELL.nameBox)).toHaveText(name);
        }
    });

    test("APP-SHELL-04 Library stays highlighted under a unit and a course", async ({ page }) => {
        await page.goto(APP_ROUTES.unit(UNIT));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
        await expect(railTab(page, "library")).toHaveAttribute(ATTR.state, "on");
        await page.goto(APP_ROUTES.course("starter"));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "course");
        await expect(railTab(page, "library")).toHaveAttribute(ATTR.state, "on");
    });

    test("APP-SHELL-05 the badge count opens Badges", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.badgeCount).click();
        await expect(page).toHaveURL(/\/badges$/);
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
    });

    test("APP-SHELL-06 the brand opens Library", async ({ page }) => {
        await page.goto(APP_ROUTES.badges);
        await tid(page, SHELL.brand).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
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
        await expect(tid(menu, SHELL.menuBilling)).toContainText("Plan and billing");
        await expect(tid(menu, SHELL.menuSignOut)).toContainText("Sign out");
        await shellScreen(page).click({ position: { x: 5, y: 5 } });
        await expect(menu).toBeHidden();
        await expect(button).toHaveAttribute("aria-expanded", "false");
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
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "exercise");
        await expect(rail(page)).toBeHidden();
        await expect(tid(page, SHELL.topbar)).toBeVisible();
    });

    test("APP-SHELL-10 a fresh learner has no badges", async ({ page, seedProgress }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.badgeCount)).toHaveText("0 badges");
    });

    test("APP-SHELL-11 the count follows seeded and new badges", async ({
        page,
        seedProgress,
        setKeyboard,
    }) => {
        pending("APP-PROGRESS", "APP-DONE");
        await proWhenGated(page);
        const catalog = await readOutline(page);
        const courses = await readCourseMap(page);
        const progress = personaProgress("midway", catalog);
        const seeded = earnedBadges(progress, catalog, courses);
        await setKeyboard("win");
        await seedProgress(progress);
        await openExercise(page, LOCK.id);
        await expect(tid(page, SHELL.badgeCount)).toHaveText(badgeLabel(seeded));
        await page.evaluate(() => {
            document.documentElement.dataset["e2eMarker"] = "same page";
        });
        await finishLock(page, "win");
        await expect(tid(page, SHELL.badgeCount)).toHaveText(badgeLabel(seeded + 1));
        await expect(page.locator("html")).toHaveAttribute("data-e2e-marker", "same page");
    });

    test("APP-SHELL-12 Tab reveals the skip link, which moves focus to the heading", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.badges);
        await page.evaluate(() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        });
        const skip = tid(page, SHELL.skipLink);
        await page.keyboard.press("Tab");
        // WebKit moves to links with Option+Tab unless full keyboard access is on, and that
        // setting differs between macOS and Linux, so either chord is accepted.
        if (!(await skip.evaluate((el) => el === document.activeElement))) {
            await page.keyboard.press("Alt+Tab");
        }
        await expect(skip).toBeFocused();
        await expect(skip).toBeInViewport();
        await page.keyboard.press("Enter");
        await expect(screenHeading(page)).toBeFocused();
    });

    test("APP-SHELL-13 the profile item opens the profile under Badges", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        await tid(page, SHELL.menuProfile).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "profile");
        await expect(tid(page, SHELL.accountMenu)).toBeHidden();
        await expect(railTab(page, "badges")).toHaveAttribute(ATTR.state, "on");
        await expect(railTab(page, "badges")).toHaveAttribute("aria-current", "page");
    });

    test("APP-SHELL-14 the brand fonts and Treasury tokens load", async ({ page, baseURL }) => {
        const fonts: { url: string; status: number }[] = [];
        page.on("response", (res) => {
            if (res.request().resourceType() === "font")
                fonts.push({ url: res.url(), status: res.status() });
        });
        await page.goto(APP_ROUTES.library);
        const loaded = await page.evaluate(async () => {
            await document.fonts.ready;
            const specs = ["16px Manrope", '12px "Roboto Mono"'];
            return Promise.all(specs.map(async (spec) => (await document.fonts.load(spec)).length));
        });
        expect(loaded, "faces loaded for Manrope and Roboto Mono").toEqual([
            expect.any(Number),
            expect.any(Number),
        ]);
        expect(loaded.every((count) => count > 0)).toBe(true);
        await expect.poll(() => fonts.length).toBeGreaterThan(0);
        const origin = new URL(baseURL ?? page.url()).origin;
        for (const font of fonts) {
            expect(font.status, font.url).toBe(200);
            expect(new URL(font.url).origin, font.url).toBe(origin);
        }
        const tokens = await tid(page, SHELL.root).evaluate((shell) => ({
            primary: getComputedStyle(document.documentElement).getPropertyValue("--primary"),
            background: getComputedStyle(shell).backgroundColor,
        }));
        expect(tokens.primary.trim().toLowerCase()).toBe("#1f4d3a");
        expect(tokens.background).toBe("rgb(245, 247, 241)");
    });

    test("APP-SHELL-15 at tablet width the formula text hides and the name box stays", async ({
        page,
    }) => {
        const width = page.viewportSize()?.width ?? 0;
        test.skip(width <= 640 || width > 1000, "Only between 641 and 1000px");
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.nameBox)).toBeVisible();
        await expect(tid(page, SHELL.formulaText)).toBeHidden();
        const box = await rail(page).boundingBox();
        expect(box?.x).toBe(0);
        expect(box?.height ?? 0).toBeGreaterThan(box?.width ?? 0);
    });

    test("APP-SHELL-16 Enter opens the menu on its first item, arrows move and Tab closes", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        const button = tid(page, SHELL.accountButton);
        const menu = tid(page, SHELL.accountMenu);
        const items = menu.getByRole("menuitem");
        await button.focus();
        await page.keyboard.press("Enter");
        await expect(menu).toBeVisible();
        await expect(items.first()).toBeFocused();
        const count = await items.count();
        await page.keyboard.press("ArrowDown");
        await expect(items.nth(1 % count)).toBeFocused();
        await page.keyboard.press("ArrowUp");
        await expect(items.first()).toBeFocused();
        await page.keyboard.press("ArrowUp");
        await expect(items.last()).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(menu).toBeHidden();
        await expect(button).toHaveAttribute("aria-expanded", "false");
    });

    test("APP-SHELL-17 ArrowDown on the account button opens the menu", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).focus();
        await page.keyboard.press("ArrowDown");
        const menu = tid(page, SHELL.accountMenu);
        await expect(menu).toBeVisible();
        await expect(menu.getByRole("menuitem").first()).toBeFocused();
    });

    test("APP-SHELL-18 a click inside the menu, off its items, keeps it open", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        const menu = tid(page, SHELL.accountMenu);
        await menu.click({ position: { x: 2, y: 2 } });
        await expect(menu).toBeVisible();
    });
});
