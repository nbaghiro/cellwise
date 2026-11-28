import { ATTR, BADGE, EXTABLE, NOTFOUND, UNIT } from "../../src/contract/testids";
import {
    APP_ROUTES,
    attrs,
    emptyProgress,
    expect,
    isPhone,
    item,
    LOCK,
    readCourseMap,
    readOutline,
    screenHeading,
    scrollsSideways,
    seedPersona,
    shellScreen,
    surface,
    test,
    tid,
    UNIT_TOTAL,
    unitOf,
    pending,
} from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-UNIT. Reference: simple/simple.js initUnit and exTable.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

const row = (page: Page, id: string) => item(page, EXTABLE.row, ATTR.exercise, id);

async function expectOpens(page: Page, id: string): Promise<void> {
    await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(id)}$`));
    await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "exercise");
    await page.goBack();
    await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
}

surface("APP-UNIT", () => {
    test("APP-UNIT-01 fresh, the unit heading names its place and its courses", async ({
        page,
        seedProgress,
    }) => {
        const courses = [...(await readCourseMap(page)).entries()]
            .filter(([, units]) => units.includes(LOCK.unit))
            .map(([id]) => id);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const root = tid(page, UNIT.root);
        await expect(tid(root, UNIT.position)).toHaveText(
            new RegExp(`^Unit \\d+ of ${String(UNIT_TOTAL)}$`),
        );
        await expect(screenHeading(page)).toHaveText(LOCK.unitName);
        await expect(tid(root, UNIT.blurb)).not.toBeEmpty();
        const badge = root.locator(
            `[data-testid="${BADGE.art}"][${ATTR.badge}="unit"][${ATTR.size}="72"]`,
        );
        await expect(badge).toHaveCount(1);
        await expect(root).toContainText(/In /);
        expect(await attrs(root, UNIT.courseLink, ATTR.course)).toEqual(courses);
    });

    test("APP-UNIT-02 one row per exercise, in order, ready to start", async ({
        page,
        seedProgress,
    }) => {
        const exercises = unitOf(await readOutline(page), LOCK.unit);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const rows = tid(tid(page, EXTABLE.root), EXTABLE.row);
        await expect(rows).toHaveCount(exercises.length);
        expect(await attrs(page, EXTABLE.row, ATTR.exercise)).toEqual([...exercises]);
        for (const r of await rows.all()) {
            await expect(tid(r, EXTABLE.title)).not.toBeEmpty();
            await expect(tid(r, EXTABLE.format)).not.toBeEmpty();
            await expect(tid(r, EXTABLE.level)).toHaveText(/^(Starter|Core|Stretch)$/);
            await expect(tid(r, EXTABLE.time)).toHaveText(/^\d+ min$/);
            await expect(tid(r, EXTABLE.status)).toHaveText("Not yet");
            await expect(tid(r, EXTABLE.action)).toHaveText("Start");
        }
        await expect(tid(row(page, LOCK.id), EXTABLE.title)).toHaveText(LOCK.title);
        await expect(row(page, LOCK.id)).toContainText(
            "Keep one reference fixed while the rest move.",
        );
    });

    test("APP-UNIT-03 the side card counts down to the unit badge", async ({
        page,
        seedProgress,
    }) => {
        const exercises = unitOf(await readOutline(page), LOCK.unit);
        const n = String(exercises.length);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const card = tid(page, UNIT.sideCard);
        await expect(tid(card, UNIT.sideCount)).toHaveText(`0 of ${n}`);
        await expect(tid(card, UNIT.sideStatus)).toHaveText(`${n} exercises to go, in any order.`);
        await expect(tid(card, BADGE.row)).toBeVisible();
        const todo = tid(tid(card, UNIT.stillToDo), UNIT.stillToDoItem);
        await expect(todo).toHaveCount(exercises.length);
        expect(await attrs(card, UNIT.stillToDoItem, ATTR.exercise)).toEqual([...exercises]);
        for (const entry of await todo.all()) await expect(entry).toContainText(/\d+ ?m/);
    });

    test("APP-UNIT-04 midway, done, started and still to do read differently", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        const catalog = await seedPersona(page, seedProgress, "midway");
        const unit = catalog.units[1];
        const ids = unit?.exercises ?? [];
        await page.goto(APP_ROUTES.unit(unit?.slug ?? ""));
        for (const id of ids.slice(0, 3)) {
            await expect(row(page, id)).toHaveAttribute(ATTR.state, "complete");
            await expect(tid(row(page, id), EXTABLE.action)).toHaveText("Do again");
            await expect(tid(row(page, id), EXTABLE.status)).toHaveText(/\S/);
            await expect(tid(row(page, id), EXTABLE.status)).not.toHaveText(/Not yet|Started/);
        }
        const started = row(page, ids[3] ?? "");
        await expect(started).toHaveAttribute(ATTR.state, "started");
        await expect(tid(started, EXTABLE.status)).toHaveText("Started");
        await expect(tid(started, EXTABLE.action)).toHaveText("Continue");
        expect(await attrs(page, UNIT.stillToDoItem, ATTR.exercise)).toEqual(ids.slice(3));
    });

    test("APP-UNIT-05 complete, the side card says the unit badge is earned", async ({
        page,
        seedProgress,
    }) => {
        await seedPersona(page, seedProgress, "complete");
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        await expect(tid(page, UNIT.sideStatus)).toHaveText(
            "Earned. Every exercise in this unit is done.",
        );
        await expect(tid(page, UNIT.stillToDo)).toHaveCount(0);
    });

    test("APP-UNIT-06 Start, Continue, Do again and still to do each open the exercise", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        const catalog = await seedPersona(page, seedProgress, "midway");
        const unit = catalog.units[1];
        const ids = unit?.exercises ?? [];
        const [doneId, , , startedId, newId] = ids;
        await page.goto(APP_ROUTES.unit(unit?.slug ?? ""));
        await tid(row(page, doneId ?? ""), EXTABLE.action).click();
        await expectOpens(page, doneId ?? "");
        await tid(row(page, startedId ?? ""), EXTABLE.action).click();
        await expectOpens(page, startedId ?? "");
        await tid(row(page, newId ?? ""), EXTABLE.action).click();
        await expectOpens(page, newId ?? "");
        await item(page, UNIT.stillToDoItem, ATTR.exercise, newId ?? "").click();
        await expectOpens(page, newId ?? "");
    });

    test("APP-UNIT-07 a course link opens that course", async ({ page }) => {
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const link = tid(page, UNIT.courseLink).first();
        const course = (await link.getAttribute(ATTR.course)) ?? "";
        await link.click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.course(course)}$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "course");
    });

    test("APP-UNIT-08 an unknown unit shows the not-found screen", async ({ page }) => {
        await page.goto(APP_ROUTES.unit("not-a-unit"));
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
    });

    test("APP-UNIT-09 at phone width the side card stacks and nothing scrolls sideways", async ({
        page,
    }) => {
        test.skip(!isPhone(page), "Phone journeys run at phone width");
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const card = await tid(page, UNIT.sideCard).boundingBox();
        const table = await tid(page, EXTABLE.root).boundingBox();
        expect(card && table).toBeTruthy();
        if (card && table) {
            const stacked =
                card.y + card.height <= table.y + 1 || table.y + table.height <= card.y + 1;
            expect(stacked, "side card above or below the table").toBe(true);
        }
        expect(await scrollsSideways(page)).toBe(false);
        // The table drops columns or scrolls inside itself; either way it stays inside the window.
        const width = page.viewportSize()?.width ?? 0;
        const visible = await tid(page, EXTABLE.root).evaluate((el) => {
            const box = (el.parentElement ?? el).getBoundingClientRect();
            return box.right;
        });
        expect(visible).toBeLessThanOrEqual(width);
    });
});
