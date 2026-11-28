import { ATTR, DONE, SETTINGS } from "../../src/contract/testids";
import {
    APP_ROUTES,
    emptyProgress,
    expect,
    feedback,
    finishLock,
    hintButton,
    item,
    LOCK,
    openExercise,
    passLockStep,
    passLockSteps,
    primary,
    stepLabel,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Os } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-HINTS. Reference: simple/player.js (hint button), lt-learn.js
// LA.hint and the hints on the "lock-it" steps.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

const HINTS = [
    ["Nudge.", "Select D2 and type an equals sign."],
    ["More specific.", "Type =B2*C2, or click the cells instead of typing their addresses."],
    ["The answer.", "=B2*C2, then Enter."],
] as const;

/** Opens "Lock it with $" on the "Lock the tax rate" step and asks for two hints. */
async function lockHint(page: Page, os: Os): Promise<void> {
    await openExercise(page, LOCK.id);
    await passLockSteps(page, 3, os);
    await expect(stepLabel(page)).toHaveText(`Step 4 of ${String(LOCK.steps.length)}`);
    await hintButton(page).click();
    await hintButton(page).click();
}

surface("APP-HINTS", () => {
    test("APP-HINTS-01 the first hint is a nudge with a lightbulb", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await openExercise(page, LOCK.id);
        await hintButton(page).click();
        await expect(feedback(page)).toContainText(HINTS[0].join(" "));
        await expect(feedback(page).locator('svg[data-icon="lightbulb"]')).toBeVisible();
    });

    test("APP-HINTS-02 two more hints get more specific, then give the answer", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await openExercise(page, LOCK.id);
        for (const hint of HINTS) {
            await hintButton(page).click();
            await expect(feedback(page)).toContainText(hint.join(" "));
        }
    });

    test("APP-HINTS-03 three hints still earn the badge and are counted", async ({
        page,
        seedProgress,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        for (let i = 0; i < 3; i++) await hintButton(page).click();
        await finishLock(page, "win");
        await expect(tid(page, DONE.hints)).toHaveText("3 hints");
        await expect(tid(page, DONE.kicker)).toHaveText("Badge earned");
    });

    test("APP-HINTS-04 a step without hints has no Hint button", async ({ page, setKeyboard }) => {
        await setKeyboard("win");
        await openExercise(page, LOCK.id);
        await passLockSteps(page, 2, "win");
        await expect(stepLabel(page)).toHaveText(`Step 3 of ${String(LOCK.steps.length)}`);
        await expect(hintButton(page)).toBeHidden();
    });

    test("APP-HINTS-05 the Hint button hides once a step passes", async ({ page, setKeyboard }) => {
        await setKeyboard("win");
        await openExercise(page, LOCK.id);
        await expect(hintButton(page)).toBeVisible();
        await passLockStep(page, 0, "win");
        await expect(hintButton(page)).toBeHidden();
        await primary(page).click();
        await expect(hintButton(page)).toBeVisible();
    });

    test("APP-HINTS-06 a hint that names a shortcut follows the keyboard setting", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("mac");
        await lockHint(page, "mac");
        await expect(feedback(page)).toContainText("press Cmd+T so it reads $G$1");
        await expect(feedback(page)).not.toContainText("F4");
        await page.goto(APP_ROUTES.profile);
        await item(page, SETTINGS.keyboardOption, ATTR.value, "win").click();
        await lockHint(page, "win");
        await expect(feedback(page)).toContainText("press F4 so it reads $G$1");
        await expect(feedback(page)).not.toContainText("Cmd+T");
    });
});
