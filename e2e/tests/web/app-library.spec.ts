import { ATTR, BADGE, LIBRARY, PLAYER } from "../../src/contract/testids";
import {
    APP_ROUTES,
    attrs,
    badgeCount,
    doneWith,
    emptyProgress,
    expect,
    item,
    literal,
    LOCK,
    personaProgress,
    proWhenGated,
    readOutline,
    screenHeading,
    seedPersona,
    shellScreen,
    STARTER,
    surface,
    test,
    tid,
    UNIT_TOTAL,
} from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-LIBRARY. Reference: simple/simple.js initExplore.

const filter = (page: Page, value: string) => item(page, LIBRARY.filterOption, ATTR.value, value);
const unitSlugs = (page: Page) => attrs(page, LIBRARY.unitCard, ATTR.unit);

surface("APP-LIBRARY", () => {
    test("APP-LIBRARY-01 the heading and summary count the catalogue", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await readOutline(page);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        await expect(screenHeading(page)).toHaveText("Library");
        const courses = await tid(page, LIBRARY.courseCard).count();
        const exercises = catalog.units.reduce((sum, u) => sum + u.exercises.length, 0);
        expect(catalog.units).toHaveLength(UNIT_TOTAL);
        await expect(tid(page, LIBRARY.summary)).toHaveText(
            `${String(courses)} courses, ${String(UNIT_TOTAL)} units and ${String(exercises)} exercises. ` +
                "Everything is open, so start wherever you like. Each exercise you finish earns its badge.",
        );
    });

    test("APP-LIBRARY-02 a fresh learner gets a good first one", async ({ page, seedProgress }) => {
        const catalog = await readOutline(page);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        const card = tid(page, LIBRARY.continueCard);
        await expect(card.getByRole("heading")).toHaveText("A good first one");
        const items = tid(card, LIBRARY.continueItem);
        await expect(items).toHaveCount(1);
        await expect(items).toHaveAttribute(ATTR.exercise, catalog.units[0]?.exercises[0] ?? "");
        await expect(items.locator('svg[data-icon="play"]')).toBeVisible();
    });

    test("APP-LIBRARY-03 midway, Continue lists the two started exercises", async ({
        page,
        seedProgress,
    }) => {
        // The second started exercise is Pro, and Free leaves locked ones out of Continue.
        await proWhenGated(page);
        const catalog = await seedPersona(page, seedProgress, "midway");
        const started = Object.keys(personaProgress("midway", catalog).started);
        await page.goto(APP_ROUTES.library);
        const card = tid(page, LIBRARY.continueCard);
        await expect(card.getByRole("heading")).toHaveText("Continue");
        const items = tid(card, LIBRARY.continueItem);
        await expect(items).toHaveCount(2);
        expect((await attrs(card, LIBRARY.continueItem, ATTR.exercise)).sort()).toEqual(
            [...started].sort(),
        );
        for (const entry of await items.all()) await expect(entry).toContainText(/, \d+ min/);
    });

    test("APP-LIBRARY-04 a continue item opens its exercise", async ({ page, seedProgress }) => {
        await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.library);
        const first = tid(page, LIBRARY.continueItem).first();
        const id = (await first.getAttribute(ATTR.exercise)) ?? "";
        await first.click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(id)}$`));
        await expect(tid(page, PLAYER.root)).toBeVisible();
    });

    test("APP-LIBRARY-05 one card per course, with badges, count and the Free chip", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        const cards = tid(tid(page, LIBRARY.courses), LIBRARY.courseCard);
        await expect(cards.first()).toBeVisible();
        for (const card of await cards.all()) {
            await expect(
                card.locator(`[data-testid="${BADGE.art}"][${ATTR.badge}="course"]`),
            ).toHaveCount(1);
            expect(
                await card.locator(`[data-testid="${BADGE.art}"][${ATTR.badge}="unit"]`).count(),
            ).toBeGreaterThan(0);
            await expect(card.getByRole("heading")).not.toBeEmpty();
            await expect(tid(card, LIBRARY.courseCount)).toHaveText(/^\d+\/\d+$/);
            const free = (await card.getAttribute(ATTR.course)) === STARTER.id;
            await expect(tid(card, LIBRARY.courseFree)).toHaveCount(free ? 1 : 0);
        }
        const starter = item(page, LIBRARY.courseCard, ATTR.course, STARTER.id);
        await expect(starter).toContainText(STARTER.name);
        await expect(tid(starter, LIBRARY.courseFree)).toHaveText("Free");
    });

    test("APP-LIBRARY-06 a course card opens its course", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await item(page, LIBRARY.courseCard, ATTR.course, STARTER.id).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.course(STARTER.id)}$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "course");
    });

    test("APP-LIBRARY-07 fifteen unit cards in catalogue order", async ({ page, seedProgress }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        const cards = tid(tid(page, LIBRARY.units), LIBRARY.unitCard);
        await expect(cards).toHaveCount(UNIT_TOTAL);
        const all = await cards.all();
        for (const [i, card] of all.entries()) {
            await expect(
                card.locator(`[data-testid="${BADGE.art}"][${ATTR.badge}="unit"]`),
            ).toHaveCount(1);
            await expect(card).toContainText(`Unit ${String(i + 1)}`);
            await expect(card.getByRole("heading")).not.toBeEmpty();
            const total = await tid(card, BADGE.rowItem).count();
            expect(total).toBeGreaterThan(0);
            await expect(tid(card, LIBRARY.unitCount)).toHaveText(`0/${String(total)} badges`);
            await expect(card).toContainText(/\d+ min/);
        }
        const formulas = item(page, LIBRARY.unitCard, ATTR.unit, LOCK.unit);
        await expect(formulas.getByRole("heading")).toHaveText(LOCK.unitName);
    });

    test("APP-LIBRARY-08 midway, Started shows the partly done units", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.library);
        await filter(page, "started").click();
        await expect(filter(page, "started")).toHaveAttribute(ATTR.state, "on");
        await expect(filter(page, "all")).toHaveAttribute(ATTR.state, "off");
        await expect(tid(page, LIBRARY.unitCard)).toHaveCount(2);
        expect(await unitSlugs(page)).toEqual([catalog.units[1]?.slug, catalog.units[2]?.slug]);
        for (const card of await tid(page, LIBRARY.unitCard).all())
            await expect(card).toHaveAttribute(ATTR.state, "started");
    });

    test("APP-LIBRARY-09 midway, Not started then Complete", async ({ page, seedProgress }) => {
        const catalog = await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.library);
        await filter(page, "new").click();
        await expect(filter(page, "new")).toHaveAttribute(ATTR.state, "on");
        await expect(tid(page, LIBRARY.unitCard)).toHaveCount(UNIT_TOTAL - 3);
        expect(await unitSlugs(page)).toEqual(catalog.units.slice(3).map((u) => u.slug));
        await filter(page, "complete").click();
        await expect(tid(page, LIBRARY.unitCard)).toHaveCount(1);
        const only = tid(page, LIBRARY.unitCard);
        await expect(only).toHaveAttribute(ATTR.unit, catalog.units[0]?.slug ?? "");
        await expect(tid(only, LIBRARY.unitBadgeChip)).toHaveText("Unit badge");
    });

    test("APP-LIBRARY-10 fresh, Complete matches no units", async ({ page, seedProgress }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        await filter(page, "complete").click();
        await expect(tid(page, LIBRARY.unitCard)).toHaveCount(0);
        await expect(tid(page, LIBRARY.unitsEmpty)).toHaveText("No units match this filter.");
    });

    test("APP-LIBRARY-11 a unit card opens its unit", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await item(page, LIBRARY.unitCard, ATTR.unit, LOCK.unit).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(LOCK.unit)}$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
    });

    test("APP-LIBRARY-12 fresh, the badges card has none yet", async ({ page, seedProgress }) => {
        const catalog = await readOutline(page);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        const courses = await tid(page, LIBRARY.courseCard).count();
        const total =
            catalog.units.reduce((sum, u) => sum + u.exercises.length, 0) +
            catalog.units.length +
            courses;
        const card = tid(page, LIBRARY.badgesCard);
        await expect(tid(card, LIBRARY.badgesCount)).toHaveText(`0 of ${String(total)}`);
        await expect(card).toContainText("None yet. Finish any exercise to earn its badge.");
        await expect(tid(card, BADGE.art)).toHaveCount(0);
    });

    test("APP-LIBRARY-13 midway, the badges card shows recent badges and opens Badges", async ({
        page,
        seedProgress,
    }) => {
        await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.library);
        const card = tid(page, LIBRARY.badgesCard);
        await expect(tid(card, BADGE.art)).toHaveCount(6);
        const earned = ((await badgeCount(page).textContent()) ?? "").replace(/\D+/g, "");
        await expect(tid(card, LIBRARY.badgesCount)).toHaveText(new RegExp(`^${earned} of \\d+$`));
        await expect(tid(card, BADGE.art)).toHaveCount(6);
        await expect(tid(card, LIBRARY.badgesLatest)).toHaveText(/^Latest: .+, .+$/);
        await card.click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
    });

    test("APP-LIBRARY-14 complete, every course and unit shows its badge", async ({
        page,
        seedProgress,
    }) => {
        await seedPersona(page, seedProgress, "complete");
        await page.goto(APP_ROUTES.library);
        for (const card of await tid(page, LIBRARY.courseCard).all())
            await expect(card).toContainText("Course badge earned");
        const units = tid(page, LIBRARY.unitCard);
        await expect(units).toHaveCount(UNIT_TOTAL);
        for (const card of await units.all())
            await expect(tid(card, LIBRARY.unitBadgeChip)).toHaveText("Unit badge");
    });

    test("APP-LIBRARY-15 a unit card's badge row has one named badge per exercise", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await readOutline(page);
        const formulas = catalog.units.find((u) => u.slug === LOCK.unit)?.exercises ?? [];
        await seedProgress(doneWith([LOCK.id], "2026-11-18T10:00:00Z"));
        await page.goto(APP_ROUTES.library);
        const card = item(page, LIBRARY.unitCard, ATTR.unit, LOCK.unit);
        const row = tid(card, BADGE.rowItem);
        await expect(row).toHaveCount(formulas.length);
        expect(await attrs(card, BADGE.rowItem, ATTR.exercise)).toEqual([...formulas]);
        for (const badge of await row.all()) {
            const id = await badge.getAttribute(ATTR.exercise);
            await expect(badge).toHaveAttribute(ATTR.state, id === LOCK.id ? "earned" : "not-yet");
            await expect(badge).toHaveAccessibleName(/\S/);
        }
        // The title leads the name; APP-POSTMARK-06 adds whether and when it was earned.
        await expect(item(card, BADGE.rowItem, ATTR.exercise, LOCK.id)).toHaveAccessibleName(
            new RegExp(`^${literal(LOCK.title)}`),
        );
    });
});
