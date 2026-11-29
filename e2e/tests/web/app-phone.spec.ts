import {
    ATTR,
    BADGES,
    DONE,
    FMT,
    GRID,
    LIBRARY,
    PLAYER,
    PROFILE,
    REFERENCE,
    SEARCH,
    SHELL,
    STEPSTRIP,
} from "../../src/contract/testids";
import {
    APP_ROUTES,
    DESKTOP_ONLY,
    emptyProgress,
    expect,
    feedback,
    findExercise,
    finishLock,
    isPhone,
    item,
    LOCK,
    openExercise,
    pending,
    proWhenGated,
    primary,
    rail,
    readUnitRows,
    screenHeading,
    scrollsSideways,
    seedPersona,
    sheet,
    learnerProgress,
    signOutContext,
    test,
    tid,
} from "../../src/support";
import type { Locator } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-PHONE. Every journey is tagged (phone).

const top = async (locator: Locator) => (await locator.boundingBox())?.y ?? Number.NaN;
const bottom = async (locator: Locator) => {
    const box = await locator.boundingBox();
    return box ? box.y + box.height : Number.NaN;
};

test.describe("APP-PHONE The app at phone width", () => {
    pending("APP-PHONE");
    test.beforeEach(({ page }) => {
        test.skip(!isPhone(page), "Phone journeys run at phone width");
    });

    test("APP-PHONE-01 the rail sits at the bottom, with no sideways scroll and 16px gutters", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        const viewport = page.viewportSize() ?? { width: 0, height: 0 };
        const box = await rail(page).boundingBox();
        expect(box, "rail").not.toBeNull();
        expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(viewport.height);
        expect(box?.width).toBe(viewport.width);
        await expect(rail(page).getByText("Library")).toBeVisible();
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect((await screenHeading(page).boundingBox())?.x).toBe(16);
        expect((await tid(page, SHELL.brand).boundingBox())?.x).toBe(16);
    });

    test("APP-PHONE-02 the library's side column stacks above the courses", async ({ page }) => {
        pending("APP-LIBRARY");
        await page.goto(APP_ROUTES.library);
        const courses = await top(tid(page, LIBRARY.courses));
        for (const side of [SEARCH.input, LIBRARY.continueCard, LIBRARY.badgesCard])
            expect(await bottom(tid(page, side)), side).toBeLessThanOrEqual(courses);
        expect(await scrollsSideways(page)).toBe(false);
    });

    test("APP-PHONE-03 tapping a cell edits it, clear of the on-screen keyboard", async ({
        page,
    }) => {
        pending("APP-EXERCISE");
        await proWhenGated(page);
        await openExercise(page, LOCK.id);
        const g = sheet(page);
        await g.ready();
        await g.cell("D2").tap();
        await expect(g.nameBox).toHaveText("D2");
        await page.keyboard.type("=B2*C2");
        await expect(g.cell("D2")).toBeInViewport();
        await expect(tid(page, PLAYER.footer)).toBeInViewport();
        await page.keyboard.press("Enter");
        await g.expectValue("D2", "$54.00");
        await expect(feedback(page)).toHaveAttribute(ATTR.state, "ok");
        await expect(primary(page)).toBeInViewport();
    });

    test("APP-PHONE-04 predict, choice and chart-pick steps work by tap", async ({ page }) => {
        pending("FMT-PREDICT", "FMT-CHOICE", "FMT-CHART");
        const steps = [
            ["predict", FMT.predict.option],
            ["choice", FMT.choice.card],
            ["chart", FMT.chart.pick],
        ] as const;
        for (const [format, option] of steps) {
            await page.goto(APP_ROUTES.harnessFormat(format));
            await tid(page, option).first().tap();
            await primary(page).tap();
            await expect(feedback(page), format).toHaveAttribute(ATTR.state, /^(ok|bad)$/);
            expect(await scrollsSideways(page), format).toBe(false);
        }
    });

    test("APP-PHONE-05 a desktop-only format explains it needs a keyboard", async ({
        page,
        seedProgress,
    }) => {
        pending("APP-EXERCISE");
        pending("CONTENT-CATALOG");
        const id = await findExercise(page, "formatting", { format: DESKTOP_ONLY[0] });
        const others = (await readUnitRows(page, "formatting")).filter((r) => r.id !== id);
        await seedProgress(emptyProgress());
        await openExercise(page, id);
        const notice = tid(page, PLAYER.desktopOnly);
        await expect(notice).toContainText(/computer with a keyboard/i);
        await expect(tid(page, GRID.root)).toHaveCount(0);
        const links = notice.getByRole("link");
        expect(await links.count()).toBeGreaterThan(0);
        const href = (await links.first().getAttribute("href")) ?? "";
        expect(others.map((r) => APP_ROUTES.exercise(r.id))).toContain(href);
        const stored = await learnerProgress(page);
        expect(Object.keys(stored.started)).not.toContain(id);
    });

    test("APP-PHONE-06 badges wrap and profile tallies stack", async ({ page, seedProgress }) => {
        pending("APP-BADGES", "APP-PROFILE");
        await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.badges);
        expect(await scrollsSideways(page)).toBe(false);
        const wall = tid(page, BADGES.wallItem);
        // The wall can still be rendering as the account's progress arrives.
        await expect
            .poll(async () => (await top(wall.last())) > (await top(wall.first())))
            .toBe(true);
        await page.goto(APP_ROUTES.profile);
        expect(await scrollsSideways(page)).toBe(false);
        expect(await top(tid(page, PROFILE.countUnit))).toBeGreaterThanOrEqual(
            await bottom(tid(page, PROFILE.countExercise)),
        );
        expect(await top(tid(page, PROFILE.countCourse))).toBeGreaterThanOrEqual(
            await bottom(tid(page, PROFILE.countUnit)),
        );
    });

    test("APP-PHONE-07 an exercise stacks task, sheet and how-to", async ({ page }) => {
        pending("APP-EXERCISE", "APP-STEPSTRIP");
        await proWhenGated(page);
        await openExercise(page, LOCK.id);
        const g = sheet(page);
        await g.ready();
        expect(await bottom(tid(page, PLAYER.taskHead))).toBeLessThanOrEqual(await top(g.root));
        expect(await bottom(g.root)).toBeLessThanOrEqual(await top(tid(page, PLAYER.howTo)));
        const toggle = tid(page, STEPSTRIP.toggle);
        await toggle.tap();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await toggle.tap();
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await tid(page, PLAYER.howTo).scrollIntoViewIfNeeded();
        await expect(tid(page, PLAYER.footer)).toBeInViewport();
        expect(await scrollsSideways(page)).toBe(false);
    });

    test("APP-PHONE-08 the completion moment fits the width", async ({ page, setKeyboard }) => {
        pending("APP-DONE");
        await proWhenGated(page);
        await setKeyboard("win");
        await openExercise(page, LOCK.id);
        await finishLock(page, "win");
        expect(await bottom(tid(page, DONE.badge))).toBeLessThanOrEqual(
            await top(tid(page, DONE.time)),
        );
        expect(await bottom(tid(page, DONE.time))).toBeLessThanOrEqual(await top(primary(page)));
        expect(await scrollsSideways(page)).toBe(false);
        const width = page.viewportSize()?.width ?? 0;
        const box = await tid(page, DONE.root).boundingBox();
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    });

    test("APP-PHONE-09 the reference shows the list, then one function", async ({ page }) => {
        pending("APP-REFERENCE");
        await page.goto(APP_ROUTES.reference);
        await expect(tid(page, REFERENCE.list)).toBeVisible();
        await expect(tid(page, REFERENCE.detail)).toBeHidden();
        await item(page, REFERENCE.item, ATTR.fn, "XLOOKUP").tap();
        await expect(tid(page, REFERENCE.detail)).toBeVisible();
        await expect(tid(page, REFERENCE.name)).toHaveText("XLOOKUP");
        await expect(tid(page, REFERENCE.list)).toBeHidden();
        await page.getByRole("button", { name: /all functions|back/i }).tap();
        await expect(tid(page, REFERENCE.list)).toBeVisible();
        expect(await scrollsSideways(page)).toBe(false);
    });

    test("APP-PHONE-10 the account menu fits inside the window", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        const menu = tid(page, SHELL.accountMenu);
        await expect(menu).toBeVisible();
        const box = await menu.boundingBox();
        const width = page.viewportSize()?.width ?? 0;
        expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    });

    test("APP-PHONE-11 in landscape the sheet fits the short height", async ({ page }) => {
        pending("APP-EXERCISE");
        await proWhenGated(page);
        await openExercise(page, LOCK.id);
        const portrait = page.viewportSize() ?? { width: 412, height: 915 };
        await page.setViewportSize({ width: portrait.height, height: portrait.width });
        const g = sheet(page);
        await g.ready();
        const box = await g.root.boundingBox();
        expect(box?.height ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(portrait.width);
        const scrolls = await g.viewport.evaluate((el) => {
            const style = getComputedStyle(el);
            return /(auto|scroll)/.test(style.overflowY) || /(auto|scroll)/.test(style.overflow);
        });
        expect(scrolls, "the sheet scrolls inside itself").toBe(true);
        await g.select("D2");
        await expect(g.cell("D2")).toBeInViewport();
    });

    test("APP-PHONE-12 the auth pages and billing fit the width", async ({ page }) => {
        pending("AUTH-PAGES", "BILL-CHECKOUT");
        await page.goto(APP_ROUTES.billing);
        await expect(screenHeading(page)).toBeVisible();
        expect(await scrollsSideways(page)).toBe(false);
        await signOutContext(page);
        for (const path of [APP_ROUTES.signIn, APP_ROUTES.signUp, APP_ROUTES.forgot]) {
            await page.goto(path);
            await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
            expect(await scrollsSideways(page), path).toBe(false);
        }
    });
});
