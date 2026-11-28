import {
    ATTR,
    BADGE,
    EXTABLE,
    FMT,
    LIBRARY,
    PLAYER,
    SETTINGS,
    STEPSTRIP,
} from "../../src/contract/testids";
import {
    APP_ROUTES,
    badgeCount,
    badgeDate,
    badgeLabel,
    chord,
    completion,
    DATE_LOCALE,
    done,
    doneWith,
    emptyProgress,
    expect,
    finishLock,
    FIXED_NOW,
    item,
    LOCK,
    openExercise,
    pending,
    readProgress,
    readRaw,
    seedRaw,
    SheetGrid,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { LocalProgress, Os, ShortcutId } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-PROGRESS, and "Signed-out progress" for the storage shapes.
// Reference: app/demo.js DEMO.save and the SP.complete wrapper.

const OS: Os = "win";
const NOTICE = /won.t be saved in this browser/i;

test.use({ locale: DATE_LOCALE });

/** Makes every localStorage write throw, as a full quota does. Reads still work. */
async function fillQuota(page: Page): Promise<void> {
    await page.addInitScript(() => {
        Storage.prototype.setItem = function setItem(): void {
            throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        };
    });
}

surface("APP-PROGRESS", () => {
    test.beforeEach(async ({ setKeyboard }) => {
        await setKeyboard(OS);
    });

    test("APP-PROGRESS-01 an opened exercise is stored as started and shows in Continue", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await tid(page, PLAYER.close).click();
        await page.reload();
        const stored = await readProgress(page);
        expect(stored?.version).toBe(1);
        expect(Object.keys(stored?.started ?? {})).toEqual([LOCK.id]);
        expect(new Date(stored?.started[LOCK.id] ?? "").getTime()).toBeGreaterThanOrEqual(
            FIXED_NOW.getTime(),
        );
        await page.goto(APP_ROUTES.library);
        await expect(item(page, LIBRARY.continueItem, ATTR.exercise, LOCK.id)).toBeVisible();
    });

    test("APP-PROGRESS-02 a finished exercise keeps its badge and date after a reload", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        await page.reload();
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        const row = item(page, EXTABLE.row, ATTR.exercise, LOCK.id);
        await expect(row).toHaveAttribute(ATTR.state, "complete");
        await expect(tid(row, BADGE.art)).toHaveAccessibleName(
            `${LOCK.title} badge, earned ${badgeDate(FIXED_NOW)}`,
        );
    });

    test("APP-PROGRESS-03 finishing again keeps the first date and adds no badge", async ({
        page,
        seedProgress,
    }) => {
        const first = "2026-11-03T10:00:00Z";
        await seedProgress(doneWith([LOCK.id], first));
        await openExercise(page, LOCK.id);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await finishLock(page, OS);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        const stored = await readProgress(page);
        expect(stored?.done[LOCK.id]?.finishedAt).toBe(first);
        expect(Object.keys(stored?.done ?? {})).toEqual([LOCK.id]);
    });

    test("APP-PROGRESS-04 malformed progress opens as fresh and is replaced on the next save", async ({
        page,
    }) => {
        await seedRaw(page, STORAGE.progress, "{not json");
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await expect(tid(page, LIBRARY.continueCard).getByRole("heading")).toHaveText(
            "A good first one",
        );
        await openExercise(page, LOCK.id);
        await expect.poll(() => readRaw(page, STORAGE.progress)).not.toBe("{not json");
        const stored = await readProgress(page);
        expect(stored).toMatchObject({ version: 1, done: {} });
        expect(Object.keys(stored?.started ?? {})).toEqual([LOCK.id]);
    });

    test("APP-PROGRESS-05 an unknown exercise id is left out of counts but kept", async ({
        page,
        seedProgress,
    }) => {
        const retired = `${LOCK.unit}/no-longer-here`;
        await seedProgress(doneWith([retired], "2026-10-01T10:00:00Z"));
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await openExercise(page, LOCK.id);
        await expect
            .poll(async () => Object.keys((await readProgress(page))?.started ?? {}))
            .toEqual([LOCK.id]);
        expect((await readProgress(page))?.done[retired]?.finishedAt).toBe("2026-10-01T10:00:00Z");
    });

    test("APP-PROGRESS-06 blocked storage keeps the app working with a notice", async ({
        page,
        blockStorage,
    }) => {
        await blockStorage();
        await page.goto(APP_ROUTES.library);
        await expect(page.getByText(NOTICE)).toHaveCount(1);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await expect(page.getByText(NOTICE)).toHaveCount(1);
    });

    test("APP-PROGRESS-07 another tab's finish updates the badge count", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        const other = await page.context().newPage();
        await other.goto(APP_ROUTES.exercise(LOCK.id));
        await finishLock(other, OS);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await other.close();
    });

    test("APP-PROGRESS-08 a completion records hints, seconds and first try", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await tid(page, PLAYER.hint).click();
        await page.clock.runFor(90_000);
        await finishLock(page, OS);
        const entry = (await readProgress(page))?.done[LOCK.id];
        expect(entry).toEqual({
            finishedAt: expect.any(String),
            hints: 1,
            seconds: expect.any(Number),
            firstTry: expect.any(Boolean),
        });
        expect(entry?.seconds).toBeGreaterThanOrEqual(90);
        expect(new Date(entry?.finishedAt ?? "").getTime()).toBeGreaterThanOrEqual(
            FIXED_NOW.getTime(),
        );
    });

    test("APP-PROGRESS-09 malformed settings fall back to the default keyboard", async ({
        page,
    }) => {
        await seedRaw(page, STORAGE.settings, "[[[");
        await page.goto(APP_ROUTES.profile);
        const platform = await page.evaluate(() => navigator.platform);
        const os: Os = platform.includes("Mac") ? "mac" : "win";
        const option = (value: Os) => item(page, SETTINGS.keyboardOption, ATTR.value, value);
        await expect(option(os)).toHaveAttribute(ATTR.state, "on");
        const other: Os = os === "mac" ? "win" : "mac";
        await option(other).click();
        await expect
            .poll(
                async () =>
                    JSON.parse((await readRaw(page, STORAGE.settings)) ?? "null") as unknown,
            )
            .toEqual({ version: 1, keyboard: other });
    });

    test("APP-PROGRESS-10 an unknown version is left untouched", async ({ page }) => {
        const newer = JSON.stringify({ version: 2, things: { [LOCK.id]: "from a newer deploy" } });
        await seedRaw(page, STORAGE.progress, newer);
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await expect(page.getByText(NOTICE)).toHaveCount(1);
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        expect(await readRaw(page, STORAGE.progress)).toBe(newer);
    });

    test("APP-PROGRESS-11 a quota error keeps the session working with a notice", async ({
        page,
    }) => {
        await fillQuota(page);
        await page.goto(APP_ROUTES.library);
        await openExercise(page, LOCK.id);
        await finishLock(page, OS);
        await expect(done(page)).toBeVisible();
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await expect(page.getByText(NOTICE)).toHaveCount(1);
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        await expect(item(page, EXTABLE.row, ATTR.exercise, LOCK.id)).toHaveAttribute(
            ATTR.state,
            "complete",
        );
        await expect(page.getByText(NOTICE)).toHaveCount(1);
    });

    test("APP-PROGRESS-12 two tabs finishing at once keep both completions", async ({
        page,
        seedProgress,
    }) => {
        const other = "formulas/order-of-operations";
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        // The second tab writes its completion while the first is mid-exercise, the way the app
        // does: read the stored value and merge into it.
        const tab = await page.context().newPage();
        await tab.goto(APP_ROUTES.library);
        await tab.evaluate(
            ([key, id, entry]) => {
                const stored = JSON.parse(
                    localStorage.getItem(key) ?? "null",
                ) as LocalProgress | null;
                const next = stored ?? { version: 1, started: {}, done: {} };
                next.done[id] = entry;
                localStorage.setItem(key, JSON.stringify(next));
            },
            [STORAGE.progress, other, completion("2026-11-20T10:00:30Z")] as const,
        );
        await tab.close();
        await finishLock(page, OS);
        await page.reload();
        const stored = await readProgress(page);
        expect(Object.keys(stored?.done ?? {}).sort()).toEqual([LOCK.id, other].sort());
    });

    test("APP-PROGRESS-13 the ui, runs and drill keys hold their shapes", async ({ page }) => {
        pending("FMT-RUN", "FMT-DRILL");
        // Step strip choice.
        await openExercise(page, LOCK.id);
        await tid(page, STEPSTRIP.toggle).click();
        await tid(page, STEPSTRIP.toggle).click();
        await expect
            .poll(async () => JSON.parse((await readRaw(page, STORAGE.ui)) ?? "null") as unknown)
            .toEqual({ version: 1, stepStrip: "closed" });

        // A task run on the run sample: 24 data rows under a header, so the last row is 25.
        await page.goto(APP_ROUTES.harnessFormat("run"));
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.focus();
        const press = (id: ShortcutId) => page.keyboard.press(chord(id, OS));
        await press("jumpDown");
        await press("home");
        await page.keyboard.press("ArrowDown");
        for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
        await press("selectToEdgeDown");
        await press("fillDown");
        await press("currency");
        await press("selectRegion");
        await press("jumpUp");
        await press("selectRow");
        await press("bold");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        const runs = JSON.parse((await readRaw(page, STORAGE.runs)) ?? "null") as {
            version: number;
            best: Record<string, number>;
        } | null;
        expect(runs?.version).toBe(1);
        expect(Object.values(runs?.best ?? {})).toEqual([expect.any(Number)]);

        // One answer in the drill sample: press whatever shortcut the drill asks for now.
        await page.goto(APP_ROUTES.harnessFormat("drill"));
        const now = item(page, FMT.drill.queueItem, ATTR.state, "now");
        const asked = (await now.getAttribute(ATTR.shortcut)) ?? "";
        const DRILL: Record<string, ShortcutId> = {
            fill: "fillDown",
            sum: "autoSum",
            cur: "currency",
            edit: "edit",
            filter: "toggleFilter",
            jump: "jumpDown",
            bold: "bold",
            pct: "percent",
        };
        await tid(page, FMT.drill.card).focus();
        await press(DRILL[asked] ?? "fillDown");
        await expect
            .poll(async () => {
                const drill = JSON.parse((await readRaw(page, STORAGE.drill)) ?? "null") as {
                    version: number;
                    keys: Record<string, { seen: number; missed: number; lastAt: string }>;
                } | null;
                return drill?.version === 1 ? drill.keys[asked] : undefined;
            })
            .toEqual({ seen: 1, missed: 0, lastAt: expect.any(String) });
    });
});
