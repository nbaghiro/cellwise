import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import type { LocalRuns, Os } from "../../src/support";
import {
    APP_ROUTES,
    expect,
    item,
    selector,
    SheetGrid,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-RUN (desktop). The sample is the reference's "Seven tasks"
// on a revenue table of 24 rows (A1:E25, E2 holds =C2*D2): jump to the last row, back to A1, select
// E2:E25, fill down, format as currency, select the table, bold the header row. Personal bests are
// stored under the sample's exercise id.

const RUN_ID = "samples/run";

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

async function seedBest(page: Page, seconds: number): Promise<void> {
    const runs: LocalRuns = { version: 1, best: { [RUN_ID]: seconds } };
    await page.addInitScript(
        ([key, value]) => {
            try {
                if (sessionStorage.getItem(`${key}:seeded`)) return;
                localStorage.setItem(key, value);
                sessionStorage.setItem(`${key}:seeded`, "1");
            } catch {
                // Storage blocked: the run shows no best.
            }
        },
        [STORAGE.runs, JSON.stringify(runs)] as const,
    );
}

async function open(page: Page): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessFormat("run"));
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.ready();
    return grid;
}

const split = (page: Page, index: number) => item(page, FMT.run.split, ATTR.step, String(index));

/** Does all seven tasks with the keyboard, moving the clock on between them. */
async function runAll(page: Page, grid: SheetGrid, os: Os, pause = 400): Promise<void> {
    const keys = page.keyboard;
    const done = async (index: number) => {
        await expect(split(page, index)).toHaveAttribute(ATTR.state, "done");
        await page.clock.runFor(pause);
    };
    await grid.focus();
    await grid.press("jumpDown", os);
    await done(0);
    await grid.press("home", os);
    await done(1);
    await keys.press("ArrowDown");
    for (let i = 0; i < 4; i++) await keys.press("ArrowRight");
    for (let i = 0; i < 23; i++) await keys.press("Shift+ArrowDown");
    await done(2);
    await grid.press("fillDown", os);
    await done(3);
    await grid.press("currency", os);
    await done(4);
    await grid.press("selectRegion", os);
    await done(5);
    await grid.press("jumpUp", os);
    await grid.press("selectRow", os);
    await grid.press("bold", os);
    await done(6);
}

surface("FMT-RUN", () => {
    test.skip(({ isMobile }) => isMobile, "Task runs need a physical keyboard");

    test("FMT-RUN-01 the sample shows task 1 of 7, a stopped timer and the splits", async ({
        page,
    }) => {
        await open(page);
        const question = tid(page, FMT.run.question);
        await expect(question).toContainText(/1\s*(of|\/)\s*7/);
        await expect(question).toContainText("Jump to the last row of the data.");
        await expect(question).toContainText("Timer starts on your first key.");
        await expect(tid(page, FMT.run.timer)).toHaveText("0.0");
        await expect(tid(page, FMT.run.mouseFree)).toContainText("Mouse-free");
        await expect(page.locator(selector(FMT.run.split))).toHaveCount(7);
        await expect(tid(page, FMT.run.best)).toBeVisible();
    });

    test("FMT-RUN-02 the first key starts the timer", async ({ page }) => {
        const grid = await open(page);
        await page.clock.runFor(2000);
        await expect(tid(page, FMT.run.timer)).toHaveText("0.0");
        await grid.focus();
        await page.keyboard.press("ArrowRight");
        await page.clock.runFor(1500);
        await expect(tid(page, FMT.run.timer)).toHaveText(/^1\.\d$/);
        await expect(tid(page, FMT.run.question)).not.toContainText(
            "Timer starts on your first key.",
        );
    });

    test("FMT-RUN-03 each task done by keyboard records a split and shows the next", async ({
        page,
    }) => {
        const grid = await open(page);
        const os = await osOf(page);
        await grid.focus();
        await grid.press("jumpDown", os);
        await expect(split(page, 0)).toHaveAttribute(ATTR.state, "done");
        await expect(split(page, 0)).toContainText(/\d+\.\ds/);
        await expect(tid(page, FMT.run.question)).toContainText("Go back to A1.");
        await runAll(page, await open(page), os);
        for (let i = 0; i < 7; i++) {
            await expect(split(page, i)).toHaveAttribute(ATTR.state, "done");
            await expect(split(page, i)).toContainText(/\d+\.\ds/);
        }
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, FMT.run.mouseFree)).toContainText("Mouse-free");
    });

    test("FMT-RUN-04 clicking a cell marks the run as using the mouse", async ({ page }) => {
        const grid = await open(page);
        await grid.cell("C3").click();
        await expect(tid(page, FMT.run.mouseFree)).toContainText("Mouse used");
    });

    test("FMT-RUN-05 beating the stored best says so and stores the new best", async ({ page }) => {
        await seedBest(page, 600);
        const grid = await open(page);
        await expect(tid(page, FMT.run.best)).toContainText("600.0s");
        await runAll(page, grid, await osOf(page));
        const question = tid(page, FMT.run.question);
        await expect(question).toContainText(/New personal best: \d+\.\ds/);
        await expect(question).toContainText(/\d+\.\ds faster than before\./);
        const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE.runs);
        const best = (JSON.parse(stored ?? "{}") as Partial<LocalRuns>).best?.[RUN_ID] ?? 600;
        expect(best).toBeLessThan(600);
    });

    test("FMT-RUN-06 a slower finish says the run is complete", async ({ page }) => {
        await seedBest(page, 1);
        const grid = await open(page);
        await runAll(page, grid, await osOf(page));
        const question = tid(page, FMT.run.question);
        await expect(question).toContainText(/Run complete: \d+\.\ds/);
        await expect(question).toContainText(/\d+\.\ds off your best\./);
        const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE.runs);
        expect((JSON.parse(stored ?? "{}") as Partial<LocalRuns>).best?.[RUN_ID]).toBe(1);
    });
});
