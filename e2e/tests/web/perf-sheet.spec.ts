import type { Page } from "@playwright/test";
import { HARNESS } from "../../src/contract/testids";
import { APP_ROUTES, expect, isPhone, SheetGrid, surface, test, tid } from "../../src/support";
import { IDS } from "../api/api-stand-ins";

// Ids from .docs/e2e-surfaces.md, PERF-SHEET. Budgets are measured on desktop Chrome and a
// throttled Pixel 7 profile, and say nothing about other devices. Timings need the real clock.

test.use({ clockAt: null });

/** Milliseconds from navigation start to the app's grid-ready mark. */
async function gridReady(page: Page): Promise<number> {
    await page.goto(APP_ROUTES.exercise(IDS.firstOfUnit));
    await new SheetGrid(page).ready();
    return page.evaluate(() => {
        const mark = performance.getEntriesByName("grid-ready", "mark")[0];
        return mark ? mark.startTime : Number.POSITIVE_INFINITY;
    });
}

surface("PERF-SHEET", () => {
    test("PERF-SHEET-01 the exercise grid is ready within 1.0 s on desktop Chrome", async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== "chromium" || isPhone(page), "Measured on desktop Chrome");
        // A first load warms the dev server's module cache, so the budget measures the app.
        await gridReady(page);
        expect(await gridReady(page), "ms to grid-ready").toBeLessThan(1000);
    });

    test("PERF-SHEET-02 the exercise grid is ready within 2.5 s on a throttled Pixel 7", async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== "chromium" || !isPhone(page), "Measured on the Pixel 7 profile");
        await gridReady(page);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", {
            offline: false,
            latency: 150,
            downloadThroughput: (1.6 * 1024 * 1024) / 8,
            uploadThroughput: (750 * 1024) / 8,
        });
        expect(await gridReady(page), "ms to grid-ready").toBeLessThan(2500);
    });

    test("PERF-SHEET-03 each keystroke on a 60x26 grid renders within a frame", async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== "chromium" || isPhone(page), "Event Timing is Chromium's");
        await page.goto(APP_ROUTES.harnessGrid("blank"));
        await expect(tid(page, HARNESS.grid)).toBeVisible();
        const grid = new SheetGrid(page);
        await expect(grid.cell("Z60")).toBeAttached();
        await grid.select("B2");
        await page.evaluate(() => {
            const slow: { name: string; duration: number }[] = [];
            Reflect.set(window, "slow", slow);
            new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    slow.push({ name: entry.name, duration: entry.duration });
                }
            }).observe({ type: "longtask", buffered: false });
            new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (/^key|^input|^beforeinput/.test(entry.name)) {
                        slow.push({ name: entry.name, duration: entry.duration });
                    }
                }
            }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
        });
        await page.keyboard.type("=SUM(A1:A60)*2+ROUND(B3/7,2)");
        await page.keyboard.press("Enter");
        await page.evaluate(
            () =>
                new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve)),
                ),
        );
        const slow = await page.evaluate(
            () => Reflect.get(window, "slow") as { name: string; duration: number }[],
        );
        expect(
            slow.filter((e) => e.name === "self" && e.duration > 50),
            "long tasks",
        ).toEqual([]);
        expect(
            slow.filter((e) => e.name !== "self" && e.duration > 16),
            "slow keystrokes",
        ).toEqual([]);
    });
});
