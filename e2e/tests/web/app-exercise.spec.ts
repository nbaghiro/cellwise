import { ATTR, EXTABLE, FMT, GRID, LIBRARY, NOTFOUND, PLAYER } from "../../src/contract/testids";
import {
    animations,
    APP_ROUTES,
    completion,
    DESKTOP_ONLY,
    done,
    doneWith,
    emptyProgress,
    expect,
    feedback,
    findExercise,
    hintButton,
    isPhone,
    item,
    LOCK,
    openExercise,
    passLockStep,
    passLockSteps,
    pending,
    primary,
    learnerProgress,
    sheet,
    shellScreen,
    stepLabel,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Os } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-EXERCISE. Reference: simple/exvars.js initExB and evAfter,
// simple/player.js PLAYER.run, and the "lock-it" lesson in simple/lt-learn.js.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

/** The reference's shake keyframes (plshake in player.css), allowing for a scoped or hashed name. */
const SHAKE = /shake/i;

const OS: Os = "win";
const step = (n: number) => `Step ${String(n)} of ${String(LOCK.steps.length)}`;

surface("APP-EXERCISE", () => {
    test.beforeEach(async ({ setKeyboard }) => {
        await setKeyboard(OS);
    });

    test("APP-EXERCISE-01 the header names the exercise, its place and its badge", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await expect(tid(page, PLAYER.close)).toBeVisible();
        await expect(tid(page, PLAYER.title)).toHaveText(LOCK.title);
        await expect(tid(page, PLAYER.where)).toHaveText(LOCK.where);
        await expect(tid(page, PLAYER.progressStep)).toHaveCount(LOCK.steps.length);
        await expect(tid(page, PLAYER.badgeChip)).toHaveText("Finish to earn this badge");
    });

    test("APP-EXERCISE-02 the task sits above the sheet, with targets and the how-to", async ({
        page,
    }) => {
        await openExercise(page, LOCK.id);
        const head = tid(page, PLAYER.taskHead);
        await expect(tid(head, PLAYER.stepLabel)).toHaveText(step(1));
        await expect(tid(head, PLAYER.stepTitle)).toHaveText(LOCK.steps[0]);
        await expect(tid(head, PLAYER.task)).toHaveText(
            "In D2, multiply the price by the quantity.",
        );
        const g = sheet(page);
        await g.ready();
        await g.expectMark("D2", "target");
        const headBox = await head.boundingBox();
        const gridBox = await g.root.boundingBox();
        expect((headBox?.y ?? 0) + (headBox?.height ?? 0)).toBeLessThanOrEqual(gridBox?.y ?? 0);
        const how = tid(page, PLAYER.howTo);
        await expect(how).toContainText("How to do it");
        await expect(how).toContainText("A formula starts with =");
        await expect(tid(how, PLAYER.keys)).toContainText("F2");
    });

    test("APP-EXERCISE-03 a live-checked step has no Check button and says what it sees", async ({
        page,
    }) => {
        await openExercise(page, LOCK.id);
        await expect(tid(page, PLAYER.footer).getByRole("button", { name: "Check" })).toHaveCount(
            0,
        );
        await expect(feedback(page)).toContainText("D2 is still empty.");
    });

    test("APP-EXERCISE-04 a wrong formula gets the specific miss", async ({ page }) => {
        await openExercise(page, LOCK.id);
        await sheet(page).enter("D2", "=B2+C2");
        await expect(feedback(page)).toHaveAttribute(ATTR.state, "live");
        await expect(feedback(page)).toContainText("D2 shows $16.50.");
        await expect(primary(page)).not.toHaveText(/Continue|Finish/);
    });

    test("APP-EXERCISE-05 the right formula passes the step", async ({ page }) => {
        await openExercise(page, LOCK.id);
        const g = sheet(page);
        await g.enter("D2", "=B2*C2");
        await expect(feedback(page)).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback(page)).toContainText("Right: $54.00.");
        await g.expectMark("D2", "ok");
        await expect(primary(page)).toBeVisible();
        await expect(primary(page)).toHaveText("Continue");
    });

    test("APP-EXERCISE-06 Continue moves on and marks the progress", async ({ page }) => {
        await openExercise(page, LOCK.id);
        await passLockStep(page, 0, OS);
        await primary(page).click();
        await expect(stepLabel(page)).toHaveText(step(2));
        await expect(tid(page, PLAYER.stepTitle)).toHaveText(LOCK.steps[1]);
        const dots = tid(page, PLAYER.progressStep);
        await expect(item(page, PLAYER.progressStep, ATTR.step, "0")).toHaveAttribute(
            ATTR.state,
            "done",
        );
        await expect(item(page, PLAYER.progressStep, ATTR.step, "1")).toHaveAttribute(
            ATTR.state,
            "now",
        );
        await expect(dots.nth(2)).toHaveAttribute(ATTR.state, "todo");
    });

    test("APP-EXERCISE-07 a wrong Check says why, shakes the sheet and counts the miss", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await passLockSteps(page, 2, OS);
        await expect(stepLabel(page)).toHaveText(step(3));
        await item(page, FMT.predict.option, ATTR.option, "0").click();
        await primary(page).click();
        await expect(feedback(page)).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback(page)).toContainText("Not quite. It's =D4*G3.");
        await expect(tid(page, PLAYER.root)).toHaveAttribute(ATTR.misses, "1");
        // The reveal flashes cells on every answer, so only the shake keyframes count.
        await expect.poll(() => animations(tid(page, PLAYER.stage), SHAKE)).toBeGreaterThan(0);
        await expect(primary(page)).toHaveText("Continue");
        await primary(page).click();
        for (const i of [3, 4]) {
            await passLockStep(page, i, OS);
            await primary(page).click();
        }
        await expect(done(page)).toBeVisible();
    });

    test("APP-EXERCISE-08 a read-only step offers Continue straight away", async ({ page }) => {
        // Mixed references opens on a concept card.
        await openExercise(page, "formulas/mixed-references");
        await expect(stepLabel(page)).toHaveText(/^Step 1 of \d+$/);
        await expect(tid(page, FMT.concept.root)).toBeVisible();
        await expect(primary(page)).toHaveText("Continue");
        await expect(feedback(page)).toHaveText(/then continue\.$/);
    });

    test("APP-EXERCISE-09 closing mid-exercise returns to the unit, marked started", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await passLockStep(page, 0, OS);
        await tid(page, PLAYER.close).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(LOCK.unit)}$`));
        const row = item(page, EXTABLE.row, ATTR.exercise, LOCK.id);
        await expect(row).toHaveAttribute(ATTR.state, "started");
        await expect(tid(row, EXTABLE.status)).toHaveText("Started");
        await page.goto(APP_ROUTES.library);
        await expect(item(page, LIBRARY.continueItem, ATTR.exercise, LOCK.id)).toBeVisible();
    });

    test("APP-EXERCISE-10 an earned exercise says so and plays normally", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(doneWith([LOCK.id], "2026-11-12T10:00:00Z"));
        await openExercise(page, LOCK.id);
        await expect(tid(page, PLAYER.badgeChip)).toHaveText("Badge earned");
        await passLockStep(page, 0, OS);
        await expect(primary(page)).toHaveText("Continue");
    });

    test("APP-EXERCISE-11 focus lands in the grid without scrolling", async ({ page }) => {
        await openExercise(page, LOCK.id);
        const g = sheet(page);
        await g.ready();
        await expect(g.body).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("APP-EXERCISE-12 the sheet keeps fitting when the window resizes", async ({ page }) => {
        test.skip(isPhone(page), "Desktop only");
        await openExercise(page, LOCK.id);
        const g = sheet(page);
        await g.ready();
        for (const size of [
            { width: 1100, height: 700 },
            { width: 1440, height: 900 },
        ]) {
            await page.setViewportSize(size);
            await g.ready();
            const stage = await tid(page, PLAYER.stage).boundingBox();
            const grid = await g.root.boundingBox();
            expect((grid?.x ?? 0) + (grid?.width ?? 0)).toBeLessThanOrEqual(
                (stage?.x ?? 0) + (stage?.width ?? 0) + 1,
            );
            const scroll = await page.evaluate(() => ({
                x: document.documentElement.scrollWidth > window.innerWidth,
                y: document.documentElement.scrollHeight > window.innerHeight,
            }));
            expect(scroll.x, "no sideways page scroll").toBe(false);
            const inner = await g.viewport.evaluate((el) => el.scrollHeight > el.clientHeight);
            expect(scroll.y && inner, "no double scrollbars").toBe(false);
        }
    });

    test("APP-EXERCISE-13 an unknown exercise links to its unit", async ({ page }) => {
        await page.goto(APP_ROUTES.exercise(`${LOCK.unit}/not-real`));
        const root = tid(page, NOTFOUND.root);
        await expect(root).toBeVisible();
        await root.getByRole("link", { name: new RegExp(LOCK.unitName) }).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(LOCK.unit)}$`));
    });

    test("APP-EXERCISE-14 a desktop-only format on a phone explains itself", async ({ page }) => {
        test.skip(!isPhone(page), "Phone journeys run at phone width");
        pending("CONTENT-CATALOG");
        const id = await findExercise(page, "formatting", { format: DESKTOP_ONLY[0] });
        await openExercise(page, id);
        await expect(tid(page, PLAYER.desktopOnly)).toBeVisible();
        await expect(tid(page, GRID.root)).toHaveCount(0);
    });

    test("APP-EXERCISE-15 a reload mid-exercise starts again at step 1, still started", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await passLockStep(page, 0, OS);
        await primary(page).click();
        await sheet(page).enter("D3", "5");
        await page.reload();
        await expect(stepLabel(page)).toHaveText(step(1));
        const g = sheet(page);
        await g.expectValue("D2", "");
        await g.expectValue("D3", "");
        const stored = await learnerProgress(page, { id: LOCK.id, state: "started" });
        expect(Object.keys(stored?.started ?? {})).toContain(LOCK.id);
    });

    test("APP-EXERCISE-16 browser Back mid-step leaves like the close button", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        await tid(item(page, EXTABLE.row, ATTR.exercise, LOCK.id), EXTABLE.action).click();
        await expect(tid(page, PLAYER.root)).toBeVisible();
        await passLockStep(page, 0, OS);
        await primary(page).click();
        await page.goBack();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
        const stored = await learnerProgress(page, { id: LOCK.id, state: "started" });
        expect(Object.keys(stored?.started ?? {})).toContain(LOCK.id);
        await page.goForward();
        await expect(stepLabel(page)).toHaveText(step(1));
    });

    test("APP-EXERCISE-17 start over resets the steps, hints and timer", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(doneWith([LOCK.id], "2026-11-12T10:00:00Z"));
        await openExercise(page, LOCK.id);
        await hintButton(page).click();
        await passLockStep(page, 0, OS);
        await primary(page).click();
        await page.clock.runFor(65_000);
        const footer = tid(page, PLAYER.footer);
        await footer.getByRole("button", { name: /more|menu/i }).click();
        await page.getByRole("menuitem", { name: "Start over" }).click();
        await page.getByRole("dialog").getByRole("button", { name: "Start over" }).click();
        await expect(stepLabel(page)).toHaveText(step(1));
        await sheet(page).expectValue("D2", "");
        await expect(tid(page, PLAYER.clock)).toHaveText("0:00");
        await hintButton(page).click();
        await expect(feedback(page)).toContainText("Nudge.");
        await expect(tid(page, PLAYER.badgeChip)).toHaveText("Badge earned");
        const stored = await learnerProgress(page, { id: LOCK.id, state: "done" });
        expect(stored?.done[LOCK.id]?.finishedAt).toBe("2026-11-12T10:00:00Z");
    });

    test("APP-EXERCISE-18 reset this step restores its starting sheet", async ({ page }) => {
        await openExercise(page, LOCK.id);
        await passLockStep(page, 0, OS);
        await primary(page).click();
        const g = sheet(page);
        await g.enter("D3", "5");
        await g.expectValue("D3", "$5.00");
        await tid(page, PLAYER.footer)
            .getByRole("button", { name: /more|menu/i })
            .click();
        await page.getByRole("menuitem", { name: "Reset this step" }).click();
        await g.expectValue("D3", "");
        await g.expectValue("D2", "$54.00");
        await expect(stepLabel(page)).toHaveText(step(2));
        await expect(item(page, PLAYER.progressStep, ATTR.step, "0")).toHaveAttribute(
            ATTR.state,
            "done",
        );
    });

    test("APP-EXERCISE-19 a started exercise opens on changed content at step 1", async ({
        page,
        seedProgress,
    }) => {
        // Started under an earlier release: only the start is stored, so the current content plays.
        const progress = emptyProgress();
        progress.started[LOCK.id] = "2026-09-01T10:00:00Z";
        progress.done["formulas/order-of-operations"] = completion("2026-09-02T10:00:00Z");
        await seedProgress(progress);
        await openExercise(page, LOCK.id);
        await expect(stepLabel(page)).toHaveText(step(1));
        await expect(tid(page, PLAYER.stepTitle)).toHaveText(LOCK.steps[0]);
        await sheet(page).expectValue("D2", "");
        const stored = await learnerProgress(page, { id: LOCK.id, state: "started" });
        expect(Object.keys(stored?.started ?? {})).toContain(LOCK.id);
        expect(Object.keys(stored?.done ?? {})).not.toContain(LOCK.id);
    });
});
