import { ATTR, FMT, PLAYER, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    findExercise,
    item,
    label,
    LOCK,
    openExercise,
    passLockStep,
    pending,
    primary,
    sheet,
    stepLabel,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Os } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-KEYBOARD. Reference: simple/app.js isMac, K, keyStr, MOD.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

const keyboard = (page: Page, os: Os) => item(page, SETTINGS.keyboardOption, ATTR.value, os);

/** The help line on a fix step, from the reference's fix format. */
async function fixHelp(page: Page): Promise<void> {
    const id = await findExercise(page, LOCK.unit, { format: "fix" });
    await openExercise(page, id);
    await expect(tid(page, FMT.fix.root)).toBeVisible();
}

surface("APP-KEYBOARD", () => {
    test("APP-KEYBOARD-01 with nothing stored the keyboard follows the platform", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.profile);
        // The same reading of the platform as the app and the other journeys: the user agent,
        // which a device profile emulates.
        const agent = await page.evaluate(() => navigator.userAgent);
        const os: Os = agent.includes("Mac") ? "mac" : "win";
        await expect(keyboard(page, os)).toHaveAttribute(ATTR.state, "on");
        await expect(keyboard(page, os === "mac" ? "win" : "mac")).toHaveAttribute(
            ATTR.state,
            "off",
        );
    });

    test("APP-KEYBOARD-02 a fix step shows Mac keys on a Mac setting", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("mac");
        await fixHelp(page);
        await expect(tid(page, PLAYER.stage)).toContainText(
            "Ctrl+U edits it, Cmd+T cycles $ while editing",
        );
    });

    test("APP-KEYBOARD-03 the same step shows Windows keys on a Windows setting", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await fixHelp(page);
        await expect(tid(page, PLAYER.stage)).toContainText(
            "F2 edits it, F4 cycles $ while editing",
        );
    });

    test("APP-KEYBOARD-04 a drill shows Cmd combos on a Mac setting", async ({
        page,
        setKeyboard,
    }) => {
        pending("CONTENT-CATALOG");
        await setKeyboard("mac");
        const id = await findExercise(page, "keyboard", { title: "Fill and copy" });
        await openExercise(page, id);
        const fill = item(page, FMT.drill.queueItem, ATTR.shortcut, "fill");
        await expect(fill).toContainText("Fill down");
        await expect(fill).toContainText(label("fillDown", "mac"));
        await expect(tid(page, PLAYER.root)).toContainText("Mac keys are shown");
    });

    test("APP-KEYBOARD-05 switching keyboard mid-exercise changes the labels", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await openExercise(page, LOCK.id);
        await expect(tid(page, PLAYER.keys)).toContainText("F2");
        await tid(page, SHELL.accountButton).click();
        await tid(page, SHELL.menuProfile).click();
        await keyboard(page, "mac").click();
        await expect(keyboard(page, "mac")).toHaveAttribute(ATTR.state, "on");
        await page.goBack();
        await expect(stepLabel(page)).toBeVisible();
        await expect(tid(page, PLAYER.keys)).toContainText("Ctrl+U");
        await expect(tid(page, PLAYER.keys)).not.toContainText("F2");
    });

    test("APP-KEYBOARD-06 a key with no Mac equivalent says so", async ({ page, setKeyboard }) => {
        pending("CONTENT-CATALOG");
        await setKeyboard("mac");
        const id = await findExercise(page, "keyboard", { title: "KeyTips" });
        await openExercise(page, id);
        await expect(tid(page, PLAYER.root).getByText("Not on Mac").first()).toBeVisible();
    });

    test("APP-KEYBOARD-07 on a Mac setting both Cmd+D and Ctrl+D fill down", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("mac");
        for (const chord of ["Meta+D", "Control+D"]) {
            await openExercise(page, LOCK.id);
            await passLockStep(page, 0, "mac");
            await primary(page).click();
            const g = sheet(page);
            await g.selectRange("D2", "D6");
            await page.keyboard.press(chord);
            await g.expectRaw("D6", "=B6*C6");
            await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        }
    });
});
