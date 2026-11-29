import { ATTR, BADGE, BADGES, PLAYER } from "../../src/contract/testids";
import {
    APP_ROUTES,
    attrs,
    emptyProgress,
    expect,
    item,
    personaProgress,
    readCourses,
    readOutline,
    screenHeading,
    seedPersona,
    shellScreen,
    surface,
    test,
    tid,
    UNIT_TOTAL,
    pending,
} from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-BADGES. Reference: simple/simple.js initBadges.

const wallFilter = (page: Page, value: string) =>
    item(page, BADGES.wallFilterOption, ATTR.value, value);

surface("APP-BADGES", () => {
    test("APP-BADGES-01 fresh, the tallies start at zero", async ({ page, seedProgress }) => {
        const catalog = await readOutline(page);
        const courses = await readCourses(page);
        const exercises = catalog.units.reduce((sum, u) => sum + u.exercises.length, 0);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.badges);
        await expect(screenHeading(page)).toHaveText("Badges");
        await expect(tid(page, BADGES.root)).toContainText(
            "One badge for every exercise you finish.",
        );
        await expect(tid(page, BADGES.tallyExercise)).toContainText(`0/${String(exercises)}`);
        await expect(tid(page, BADGES.tallyUnit)).toContainText(`0/${String(UNIT_TOTAL)}`);
        await expect(tid(page, BADGES.tallyCourse)).toContainText(`0/${String(courses.length)}`);
    });

    test("APP-BADGES-02 fresh, recently earned points to the library", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.badges);
        const empty = tid(page, BADGES.recentEmpty);
        await expect(empty).toContainText(/no badges yet/i);
        await expect(tid(page, BADGES.recentItem)).toHaveCount(0);
        await empty.getByRole("link", { name: /library/i }).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
    });

    test("APP-BADGES-03 midway, up to eight recent badges open their exercises", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        const catalog = await seedPersona(page, seedProgress, "midway");
        const latest = catalog.units[2]?.exercises[0] ?? "";
        await page.goto(APP_ROUTES.badges);
        const items = tid(tid(page, BADGES.recent), BADGES.recentItem);
        await expect(items).toHaveCount(8);
        for (const entry of await items.all()) {
            await expect(tid(entry, BADGE.art)).toHaveAttribute(ATTR.size, "52");
            await expect(entry).not.toBeEmpty();
        }
        // The most recent first: the persona's newest completion is a day before the clock.
        await items.first().click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(latest)}$`));
        // A phone shows a desktop-only exercise's notice in place of the player.
        await expect(tid(page, PLAYER.root).or(tid(page, PLAYER.desktopOnly))).toBeVisible();
    });

    test("APP-BADGES-04 course and unit rows count badges and open their pages", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        const catalog = await seedPersona(page, seedProgress, "midway");
        const courses = await readCourses(page);
        await page.goto(APP_ROUTES.badges);
        await expect(tid(page, BADGES.courseItem)).toHaveCount(courses.length);
        await expect(tid(page, BADGES.unitItem)).toHaveCount(UNIT_TOTAL);
        for (const entry of await tid(page, BADGES.courseItem).all())
            await expect(entry).toContainText(/\d+\/\d+/);
        for (const [i, unit] of catalog.units.entries()) {
            const entry = item(page, BADGES.unitItem, ATTR.unit, unit.slug);
            const k = i === 0 ? unit.exercises.length : i === 1 ? 3 : i === 2 ? 2 : 0;
            await expect(entry).toContainText(`${String(k)}/${String(unit.exercises.length)}`);
            await expect(tid(entry, BADGE.art)).toHaveAttribute(
                ATTR.state,
                i === 0 ? "earned" : "not-yet",
            );
        }
        const unit = catalog.units[0]?.slug ?? "";
        await item(page, BADGES.unitItem, ATTR.unit, unit).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(unit)}$`));
        await page.goBack();
        const course = courses[0] ?? "";
        await item(page, BADGES.courseItem, ATTR.course, course).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.course(course)}$`));
    });

    test("APP-BADGES-05 the wall groups every exercise badge by unit", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await readOutline(page);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.badges);
        await expect(wallFilter(page, "all")).toHaveAttribute(ATTR.state, "on");
        const wall = tid(page, BADGES.wall);
        await expect(tid(wall, BADGES.wallUnit)).toHaveCount(UNIT_TOTAL);
        for (const unit of catalog.units) {
            const group = item(wall, BADGES.wallUnit, ATTR.unit, unit.slug);
            await expect(
                group.locator(`[data-testid="${BADGE.art}"][${ATTR.badge}="unit"]`),
            ).toHaveCount(1);
            await expect(group).toContainText(`0/${String(unit.exercises.length)}`);
            expect(await attrs(group, BADGES.wallItem, ATTR.exercise)).toEqual([...unit.exercises]);
        }
        for (const badge of await tid(wall, BADGES.wallItem).all())
            await expect(badge).toHaveAttribute(ATTR.state, "not-yet");
    });

    test("APP-BADGES-06 Earned, then Not yet, filter the wall", async ({ page, seedProgress }) => {
        pending("CONTENT-CATALOG");
        const catalog = await seedPersona(page, seedProgress, "midway");
        const earned = Object.keys(personaProgress("midway", catalog).done);
        await page.goto(APP_ROUTES.badges);
        await wallFilter(page, "earned").click();
        await expect(wallFilter(page, "earned")).toHaveAttribute(ATTR.state, "on");
        await expect(tid(page, BADGES.wallUnit)).toHaveCount(3);
        expect((await attrs(page, BADGES.wallItem, ATTR.exercise)).sort()).toEqual(earned.sort());
        await wallFilter(page, "missing").click();
        const missing = catalog.units
            .flatMap((u) => u.exercises)
            .filter((id) => !earned.includes(id));
        expect((await attrs(page, BADGES.wallItem, ATTR.exercise)).sort()).toEqual(missing.sort());
        await expect(
            item(page, BADGES.wallUnit, ATTR.unit, catalog.units[0]?.slug ?? ""),
        ).toHaveCount(0);
        for (const badge of await tid(page, BADGES.wallItem).all())
            await expect(badge).toHaveAttribute(ATTR.state, "not-yet");
    });

    test("APP-BADGES-07 complete, Not yet says every badge is earned", async ({
        page,
        seedProgress,
    }) => {
        await seedPersona(page, seedProgress, "complete");
        await page.goto(APP_ROUTES.badges);
        await wallFilter(page, "missing").click();
        await expect(tid(page, BADGES.wallItem)).toHaveCount(0);
        await expect(tid(page, BADGES.wall)).toContainText(/every badge/i);
    });

    test("APP-BADGES-08 a wall badge opens its exercise", async ({ page }) => {
        await page.goto(APP_ROUTES.badges);
        const badge = tid(page, BADGES.wallItem).first();
        const id = (await badge.getAttribute(ATTR.exercise)) ?? "";
        await badge.click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(id)}$`));
        await expect(tid(page, PLAYER.root)).toBeVisible();
    });
});
