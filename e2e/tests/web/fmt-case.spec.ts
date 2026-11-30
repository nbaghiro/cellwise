import type { Page } from "@playwright/test";
import { ATTR, DONE, FMT, PLAYER } from "../../src/contract/testids";
import type { Os, ShortcutId } from "../../src/support";
import {
    APP_ROUTES,
    chord,
    expect,
    item,
    pending,
    playById,
    proWhenGated,
    SheetGrid,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-CASE. The sample follows the reference's checkpoint, without
// a pass mark: an intro card and clock, then a SUM exam task on the orders sheet (D2:D9), a
// High/Low label filled down E2:E9, a rep-name clean (B2:B4) and a three-key drill. Cases give no
// hints.

/** A free case from the launch catalogue, for the journey that finishes one in the app. */
const CASE = "grid-basics/case-shelter-intake";

const DRILL: Record<string, ShortcutId> = {
    "Fill down": "fillDown",
    AutoSum: "autoSum",
    "Currency format": "currency",
};

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

async function open(page: Page): Promise<void> {
    await page.goto(APP_ROUTES.harnessFormat("case"));
    await expect(tid(page, FMT.case.intro)).toBeVisible();
}

const clock = (page: Page) => tid(page, PLAYER.clock);

async function startMinutes(page: Page): Promise<number> {
    const text = await clock(page).innerText();
    const match = /(\d+):00/.exec(text);
    if (!match) throw new Error(`The case clock reads ${text}`);
    return Number(match[1]);
}

async function next(page: Page, step: number): Promise<SheetGrid> {
    await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
    await tid(page, PLAYER.primary).click();
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
    return new SheetGrid(tid(page, PLAYER.stage));
}

/** Plays every step after the intro, checking each one uses its own format and offers no hint. */
async function playSteps(page: Page): Promise<void> {
    const os = await osOf(page);
    await tid(page, PLAYER.primary).click();
    await expect(tid(page, FMT.examTask.root)).toBeVisible();
    await expect(tid(page, PLAYER.hint)).toBeHidden();
    let grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.enter("D10", "=SUM(D2:D9)");

    grid = await next(page, 2);
    await expect(tid(page, FMT.examTask.root)).toBeVisible();
    await expect(tid(page, PLAYER.hint)).toBeHidden();
    await grid.enter("E2", '=IF(D2>500,"High","Low")');
    await grid.selectRange("E2", "E9");
    await grid.press("fillDown", os);

    grid = await next(page, 3);
    await expect(tid(page, FMT.clean.root)).toBeVisible();
    await expect(tid(page, PLAYER.hint)).toBeHidden();
    await grid.enter("B2", "Ana Silva");
    await grid.focus();
    await page.keyboard.press("Control+KeyE");

    await next(page, 4);
    await expect(tid(page, FMT.drill.root)).toBeVisible();
    await expect(tid(page, PLAYER.hint)).toBeHidden();
    for (let i = 0; i < 3; i++) {
        const text = await tid(page, FMT.drill.card).innerText();
        const id = Object.entries(DRILL).find(([name]) => text.includes(name))?.[1];
        if (!id) throw new Error(`No known shortcut on the card: ${text}`);
        await page.keyboard.press(chord(id, os));
    }
    await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
}

surface("FMT-CASE", () => {
    test("FMT-CASE-01 the intro card shows the case and the clock starts at its minutes", async ({
        page,
    }) => {
        await open(page);
        const intro = tid(page, FMT.case.intro);
        await expect(intro.getByRole("heading")).not.toBeEmpty();
        await expect(tid(page, PLAYER.where)).not.toBeEmpty();
        await expect(tid(page, FMT.case.rules)).toBeVisible();
        await expect(tid(page, FMT.case.mix)).toContainText("Exam task");
        await expect(clock(page)).toHaveText(/^\d+:00$/);
        expect(await startMinutes(page)).toBeGreaterThan(0);
        await expect(tid(page, PLAYER.primary)).toHaveText("Continue");
    });

    test("FMT-CASE-02 the clock counts down in minutes and seconds", async ({ page }) => {
        await open(page);
        const minutes = await startMinutes(page);
        await page.clock.runFor(1000);
        await expect(clock(page)).toHaveText(`${String(minutes - 1)}:59`);
        await page.clock.runFor(10_000);
        await expect(clock(page)).toHaveText(`${String(minutes - 1)}:49`);
    });

    test("FMT-CASE-03 under one minute left the clock turns bad", async ({ page }) => {
        await open(page);
        const minutes = await startMinutes(page);
        await page.clock.runFor((minutes * 60 - 61) * 1000);
        await expect(clock(page)).toHaveText("1:01");
        await expect(clock(page)).not.toHaveAttribute(ATTR.state, "bad");
        await page.clock.runFor(2000);
        await expect(clock(page)).toHaveText("0:59");
        await expect(clock(page)).toHaveAttribute(ATTR.state, "bad");
    });

    test("FMT-CASE-04 the clock stops at 0:00 and the case can still be finished", async ({
        page,
    }) => {
        await open(page);
        const minutes = await startMinutes(page);
        await page.clock.runFor((minutes * 60 + 30) * 1000);
        await expect(clock(page)).toHaveText("0:00");
        await expect(tid(page, PLAYER.primary)).toBeEnabled();
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, FMT.examTask.root)).toBeVisible();
        await new SheetGrid(tid(page, PLAYER.stage)).enter("D10", "=SUM(D2:D9)");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
    });

    test("FMT-CASE-05 each step uses its own format and hints follow the case's rule", async ({
        page,
    }) => {
        await open(page);
        await playSteps(page);
    });

    test("FMT-CASE-06 finishing earns the badge like any exercise, with time and hints", async ({
        page,
    }) => {
        pending("APP-DONE");
        // The harness has no completion moment, so this plays a free catalogue case in the app.
        await proWhenGated(page);
        await page.goto(APP_ROUTES.exercise(CASE));
        await expect(tid(page, PLAYER.root)).toBeVisible();
        await playById(page, CASE);
        await expect(tid(page, DONE.badge)).toBeVisible();
        await expect(tid(page, DONE.time)).toHaveText(/\d+:\d{2}/);
        await expect(tid(page, DONE.hints)).toContainText("0");
        await expect(tid(page, DONE.root)).not.toContainText(/pass mark|not passed|%/i);
    });
});
