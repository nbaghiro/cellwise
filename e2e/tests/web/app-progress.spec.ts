import {
    ATTR,
    DONE,
    BADGE,
    EXTABLE,
    FMT,
    LIBRARY,
    PLAYER,
    SETTINGS,
    SHELL,
    STEPSTRIP,
} from "../../src/contract/testids";
import {
    APP_ROUTES,
    badgeCount,
    badgeDate,
    badgeLabel,
    chord,
    DATE_LOCALE,
    done,
    doneWith,
    expect,
    FIXED_NOW,
    item,
    loadCatalog,
    LOCK,
    openExercise,
    pending,
    proWhenGated,
    playExercise,
    learnerProgress,
    LEGACY_PROGRESS,
    complete,
    readRaw,
    seedRaw,
    API_ROUTES,
    SheetGrid,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Os, ShortcutId } from "../../src/support";
import type { Page } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-PROGRESS, and "Accounts, personas and browser storage" for
// the storage shapes. Reference: app/demo.js DEMO.save and the SP.complete wrapper. Progress is the
// account's, which these journeys read through the API.

const OS: Os = "win";
const NOTICE = /saved in this browser/i;

// The journeys run on Free, so they play the first exercise of Formulas, which is free and has a
// scripted solution in the exported catalogue.
const FREE = {
    id: "formulas/order-of-operations",
    unit: "formulas",
    title: "Order of operations",
} as const;

/** Plays the free exercise, already open, to the completion moment. */
function freeExercise() {
    const exercise = loadCatalog()
        .units.flatMap((u) => u.exercises)
        .find((e) => e.id === FREE.id);
    if (!exercise) throw new Error(`${FREE.id} is missing from the exported catalogue`);
    return exercise;
}

async function finishFree(page: Page, options: { hintOnStep?: number } = {}): Promise<void> {
    await playExercise(page, freeExercise(), OS, options);
    await expect(done(page)).toBeVisible();
}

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

    test("APP-PROGRESS-01 an opened exercise is started on the account and shows in Continue", async ({
        page,
    }) => {
        await openExercise(page, FREE.id);
        await tid(page, PLAYER.close).click();
        await page.reload();
        const stored = await learnerProgress(page, { id: FREE.id, state: "started" });
        expect(Object.keys(stored.started)).toEqual([FREE.id]);
        expect(new Date(stored.started[FREE.id] ?? "").getTime()).toBeGreaterThanOrEqual(
            FIXED_NOW.getTime(),
        );
        await page.goto(APP_ROUTES.library);
        await expect(item(page, LIBRARY.continueItem, ATTR.exercise, FREE.id)).toBeVisible();
    });

    test("APP-PROGRESS-02 a finished exercise keeps its badge and date after a reload", async ({
        page,
    }) => {
        await openExercise(page, FREE.id);
        await finishFree(page);
        await learnerProgress(page, { id: FREE.id, state: "done" });
        await page.goto(APP_ROUTES.unit(FREE.unit));
        await page.reload();
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        const row = item(page, EXTABLE.row, ATTR.exercise, FREE.id);
        await expect(row).toHaveAttribute(ATTR.state, "complete");
        await expect(tid(row, BADGE.art)).toHaveAccessibleName(
            `${FREE.title} badge, earned ${badgeDate(FIXED_NOW)}`,
        );
    });

    test("APP-PROGRESS-03 finishing again keeps the first date and adds no badge", async ({
        page,
        seedProgress,
    }) => {
        const first = "2026-11-03T10:00:00Z";
        await seedProgress(doneWith([FREE.id], first));
        await openExercise(page, FREE.id);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await finishFree(page);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await page.reload();
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        const stored = await learnerProgress(page);
        expect(stored.done[FREE.id]?.finishedAt).toBe(first);
        expect(Object.keys(stored.done)).toEqual([FREE.id]);
    });

    test("APP-PROGRESS-04 progress an older build left in the browser is never read, and removed", async ({
        page,
    }) => {
        const legacy = JSON.stringify({
            version: 1,
            started: {},
            done: { [FREE.id]: { finishedAt: "2026-11-01T10:00:00Z" } },
        });
        await seedRaw(page, LEGACY_PROGRESS, legacy);
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await expect(tid(page, LIBRARY.continueCard).getByRole("heading")).toHaveText(
            "A good first one",
        );
        await page.reload();
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        expect((await learnerProgress(page)).done).toEqual({});
        expect(await readRaw(page, LEGACY_PROGRESS)).toBeNull();
    });

    test("APP-PROGRESS-05 an unknown exercise id is left out of counts but kept", async ({
        page,
        seedProgress,
    }) => {
        const retired = `${FREE.unit}/no-longer-here`;
        await seedProgress(doneWith([retired], "2026-10-01T10:00:00Z"));
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await openExercise(page, FREE.id);
        await learnerProgress(page, { id: FREE.id, state: "started" });
        expect((await learnerProgress(page)).done[retired]?.finishedAt).toBe(
            "2026-10-01T10:00:00Z",
        );
    });

    test("APP-PROGRESS-06 blocked storage keeps the app working and saving to the account", async ({
        page,
        blockStorage,
    }) => {
        await blockStorage();
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        await openExercise(page, FREE.id);
        await finishFree(page);
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await learnerProgress(page, { id: FREE.id, state: "done" });
        await expect(page.getByText(NOTICE)).toHaveCount(0);
    });

    test("APP-PROGRESS-07 another tab's finish shows once this tab is focused", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        await expect(badgeCount(page)).toHaveText(badgeLabel(0));
        const other = await page.context().newPage();
        await other.goto(APP_ROUTES.exercise(FREE.id));
        await finishFree(other);
        await learnerProgress(page, { id: FREE.id, state: "done" });
        await other.close();
        await page.bringToFront();
        await page.evaluate(() => window.dispatchEvent(new Event("focus")));
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
    });

    test("APP-PROGRESS-08 a completion records only the finish time", async ({ page }) => {
        await openExercise(page, FREE.id);
        await page.clock.runFor(90_000);
        // One hint, on a step that has them, so the moment has a hint to count.
        const hintOnStep = freeExercise().steps.findIndex((s) => s.hints > 0);
        expect(hintOnStep).toBeGreaterThanOrEqual(0);
        await finishFree(page, { hintOnStep });
        await expect(tid(page, DONE.hints)).toHaveText("1 hint");
        await expect(tid(page, DONE.time)).toHaveText(/^1:3\d$/);
        await learnerProgress(page, { id: FREE.id, state: "done" });
        const rows = (await (await page.request.get(API_ROUTES.progress)).json()) as Record<
            string,
            unknown
        >[];
        expect(rows.map((r) => Object.keys(r).sort())).toEqual([
            ["exerciseId", "finishedAt", "openedAt"],
        ]);
    });

    test("APP-PROGRESS-09 malformed settings give way to the account's keyboard", async ({
        page,
    }) => {
        await seedRaw(page, STORAGE.settings, "[[[");
        await page.goto(APP_ROUTES.profile);
        const option = (value: Os) => item(page, SETTINGS.keyboardOption, ATTR.value, value);
        await expect(option(OS)).toHaveAttribute(ATTR.state, "on");
        await expect
            .poll(
                async () =>
                    JSON.parse((await readRaw(page, STORAGE.settings)) ?? "null") as unknown,
            )
            .toEqual({ version: 1, keyboard: OS });
    });

    test("APP-PROGRESS-10 settings from a newer version are left untouched", async ({ page }) => {
        const newer = JSON.stringify({
            version: 2,
            keyboard: "mac",
            layout: "from a newer deploy",
        });
        await seedRaw(page, STORAGE.settings, newer);
        await page.goto(APP_ROUTES.profile);
        const option = (value: Os) => item(page, SETTINGS.keyboardOption, ATTR.value, value);
        await expect(option(OS)).toHaveAttribute(ATTR.state, "on");
        await openExercise(page, FREE.id);
        await finishFree(page);
        expect(await readRaw(page, STORAGE.settings)).toBe(newer);
    });

    test("APP-PROGRESS-11 a quota error keeps the session working and saving", async ({ page }) => {
        await fillQuota(page);
        await page.goto(APP_ROUTES.library);
        await openExercise(page, FREE.id);
        await finishFree(page);
        await expect(done(page)).toBeVisible();
        await expect(badgeCount(page)).toHaveText(badgeLabel(1));
        await learnerProgress(page, { id: FREE.id, state: "done" });
        await tid(page, SHELL.brand).click();
        await item(page, LIBRARY.unitCard, ATTR.unit, FREE.unit).click();
        await expect(item(page, EXTABLE.row, ATTR.exercise, FREE.id)).toHaveAttribute(
            ATTR.state,
            "complete",
        );
        await expect(page.getByText(NOTICE)).toHaveCount(0);
    });

    test("APP-PROGRESS-12 two tabs finishing at once keep both completions", async ({ page }) => {
        // Pro, so the other tab can finish an exercise beside the free one.
        await proWhenGated(page);
        const other = "formulas/joining-text";
        await openExercise(page, FREE.id);
        // The second tab's finish reaches the account while the first is mid-exercise.
        expect((await complete(page.request, other)).status()).toBe(201);
        await finishFree(page);
        await learnerProgress(page, { id: FREE.id, state: "done" });
        await page.reload();
        await expect(badgeCount(page)).toHaveText(badgeLabel(2));
        const stored = await learnerProgress(page);
        expect(Object.keys(stored.done).sort()).toEqual([FREE.id, other].sort());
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
