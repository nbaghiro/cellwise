import { ATTR, BADGE, DONE, LIBRARY, PLAYER } from "../../src/contract/testids";
import {
    APP_ROUTES,
    badgeCount,
    badgeDate,
    badgeLabel,
    DATE_LOCALE,
    done,
    doneWith,
    emptyProgress,
    expect,
    feedback,
    finishLock,
    FIXED_NOW,
    item,
    LOCK,
    openExercise,
    primary,
    readCourseUnits,
    readOutline,
    readUnitCourses,
    readUnitRows,
    surface,
    test,
    tid,
    unitOf,
} from "../../src/support";
import type { Os } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-DONE. Reference: simple/simple.js initExercise onDone.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

const OS: Os = "win";

test.use({ locale: DATE_LOCALE });

/** Animations running anywhere in the document; reduced motion leaves none. */
const running = (page: Page) =>
    page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);

/**
 * The burst's particles. The reference appends them to the body 120ms after the done screen opens
 * and removes them after 950ms. Other animations run on every finish (the badge pop, the screen's
 * entrance), so the burst is counted by its own test id.
 */
const burst = (page: Page) => tid(page, DONE.burst);

/** The line under the completion: DONE.next, or the player's feedback line that holds it. */
const nextLine = (page: Page) => tid(page, DONE.next).or(feedback(page)).first();

surface("APP-DONE", () => {
    test.beforeEach(async ({ setKeyboard }) => {
        await setKeyboard(OS);
    });

    test("APP-DONE-01 a first finish without hints stamps the postmark", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        const art = tid(tid(page, DONE.badge), BADGE.art);
        await expect(art).toHaveAttribute(ATTR.size, "140");
        await expect(art).toHaveAttribute(ATTR.state, "earned");
        await expect(art).toHaveAccessibleName(
            `${LOCK.title} badge, earned ${badgeDate(FIXED_NOW)}`,
        );
        await expect.poll(() => burst(page).count()).toBeGreaterThan(0);
        await expect(tid(page, DONE.kicker)).toHaveText("Badge earned");
        await expect(tid(page, DONE.title)).toHaveText(LOCK.title);
        await expect(tid(page, DONE.note)).toHaveText(
            "This badge is now on your profile. You didn't need a hint.",
        );
    });

    test("APP-DONE-02 the stats show time, hints and the unit's progress", async ({
        page,
        seedProgress,
    }) => {
        const formulas = unitOf(await readOutline(page), LOCK.unit);
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(tid(page, DONE.time)).toHaveText(/^\d+:\d{2}$/);
        await expect(tid(page, DONE.hints)).toHaveText("0 hints");
        await expect(tid(page, DONE.unitProgress)).toHaveText(
            `1/${String(formulas.length)} in ${LOCK.unitName}`,
        );
        const row = tid(done(page), BADGE.rowItem);
        await expect(row).toHaveCount(formulas.length);
        await expect(item(done(page), BADGE.rowItem, ATTR.exercise, LOCK.id)).toHaveAttribute(
            ATTR.state,
            "earned",
        );
    });

    test("APP-DONE-03 the footer names the next exercise in the unit", async ({
        page,
        seedProgress,
    }) => {
        const [next] = await readUnitRows(page, LOCK.unit);
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(nextLine(page)).toHaveText(
            `Next in ${LOCK.unitName}: ${next?.title ?? ""} Or pick anything else from the library.`,
        );
        await expect(primary(page)).toHaveText("Next exercise");
    });

    test("APP-DONE-04 Next exercise opens the next one not done in the unit", async ({
        page,
        seedProgress,
    }) => {
        const formulas = unitOf(await readOutline(page), LOCK.unit);
        await seedProgress(doneWith([formulas[0] ?? ""]));
        const next = formulas.find((id, i) => i > 0 && id !== LOCK.id) ?? "";
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await primary(page).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(next)}$`));
        await expect(tid(page, PLAYER.root)).toBeVisible();
    });

    test("APP-DONE-05 the last exercise in a unit earns the unit badge", async ({
        page,
        seedProgress,
    }) => {
        // The oneLeft persona leaves the first unit's case, so this seeds the same moment in
        // Formulas: every exercise done but "Lock it with $".
        const formulas = unitOf(await readOutline(page), LOCK.unit);
        await seedProgress(
            doneWith(
                formulas.filter((id) => id !== LOCK.id),
                "2026-11-10T10:00:00Z",
            ),
        );
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(tid(page, DONE.unitBadge)).toContainText(
            `Unit badge earned: ${LOCK.unitName}`,
        );
        await expect(nextLine(page)).toHaveText(
            `${LOCK.unitName} is complete. Every badge in this unit is yours.`,
        );
        await expect(primary(page)).toHaveText("Back to the unit");
        await primary(page).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(LOCK.unit)}$`));
    });

    test("APP-DONE-06 finishing a course shows its course badge", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await readOutline(page);
        const courses = await readUnitCourses(page, LOCK.unit);
        const units = new Set<string>();
        for (const course of courses)
            for (const unit of await readCourseUnits(page, course)) units.add(unit);
        const ids = catalog.units
            .filter((u) => units.has(u.slug))
            .flatMap((u) => u.exercises)
            .filter((id) => id !== LOCK.id);
        await seedProgress(doneWith(ids, "2026-11-10T10:00:00Z"));
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(tid(page, DONE.courseBadge)).toHaveCount(courses.length);
        for (const course of courses)
            await expect(item(page, DONE.courseBadge, ATTR.course, course)).toContainText(
                "Course badge earned",
            );
    });

    test("APP-DONE-07 doing an earned exercise again keeps the first date", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(doneWith([LOCK.id], "2026-11-03T10:00:00Z"));
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(tid(page, DONE.kicker)).toHaveText("Done again");
        await expect(tid(page, DONE.note)).toHaveText(
            "You already had this badge. Doing it again keeps it fresh.",
        );
        await expect(tid(tid(page, DONE.badge), BADGE.art)).toHaveAccessibleName(
            `${LOCK.title} badge, earned 3 Nov 2026`,
        );
        await page.clock.runFor(400);
        await expect(burst(page)).toHaveCount(0);
    });

    test("APP-DONE-08 the badge count goes up and the exercise leaves Continue", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await finishLock(page, OS);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await page.goto(APP_ROUTES.library);
        await expect(item(page, LIBRARY.continueItem, ATTR.exercise, LOCK.id)).toHaveCount(0);
        await expect(tid(page, LIBRARY.continueCard).getByRole("heading")).toHaveText(
            "A good first one",
        );
    });

    test("APP-DONE-09 with reduced motion the badge appears without a burst", async ({
        page,
        seedProgress,
    }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(tid(page, DONE.badge)).toBeVisible();
        expect(await running(page)).toBe(0);
    });
});
