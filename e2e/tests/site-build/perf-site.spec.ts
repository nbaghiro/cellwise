import { devices } from "@playwright/test";
import type { Page } from "@playwright/test";
import { SITE } from "../../src/contract/testids";
import { SITE_ROUTES, expect, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, PERF-SITE. Runs in site-build against the built site, on the
// Pixel 7 profile with CPU and network throttled in Chromium. The budgets say nothing about other
// devices. Timings need the real clock.

const { defaultBrowserType: _browser, ...pixel } = devices["Pixel 7"];
test.use({ ...pixel, clockAt: null });

async function throttle(page: Page): Promise<void> {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
    });
}

surface("PERF-SITE", () => {
    test.beforeEach(({ browserName }) => {
        test.skip(browserName !== "chromium", "Throttling uses the Chrome DevTools Protocol");
    });

    test("PERF-SITE-01 home on a throttled Pixel 7: LCP under 2.5 s, CLS under 0.1", async ({
        page,
    }) => {
        await page.addInitScript(() => {
            const vitals = { lcp: 0, cls: 0 };
            Reflect.set(window, "vitals", vitals);
            new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) vitals.lcp = entry.startTime;
            }).observe({ type: "largest-contentful-paint", buffered: true });
            new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const shift = entry as PerformanceEntry & {
                        value: number;
                        hadRecentInput: boolean;
                    };
                    if (!shift.hadRecentInput) vitals.cls += shift.value;
                }
            }).observe({ type: "layout-shift", buffered: true });
        });
        await throttle(page);
        await page.goto(SITE_ROUTES.home, { waitUntil: "load" });
        await expect(tid(page, SITE.headline)).toBeVisible();
        await page.waitForLoadState("networkidle");
        const vitals = await page.evaluate(
            () => Reflect.get(window, "vitals") as { lcp: number; cls: number },
        );
        expect(vitals.lcp, "LCP in ms").toBeGreaterThan(0);
        expect(vitals.lcp, "LCP in ms").toBeLessThan(2500);
        expect(vitals.cls, "CLS").toBeLessThan(0.1);
    });

    test("PERF-SITE-02 the tour iframe loads after the hero text paints", async ({ page }) => {
        await throttle(page);
        await page.goto(SITE_ROUTES.home, { waitUntil: "load" });
        const frame = tid(page, SITE.previewFrame);
        await expect(frame).toBeAttached();
        await page.waitForLoadState("networkidle");

        const timing = await page.evaluate(() => {
            const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
            const iframe = performance
                .getEntriesByType("resource")
                .find((e) => (e as PerformanceResourceTiming).initiatorType === "iframe");
            return { fcp, iframeStart: iframe?.startTime ?? -1 };
        });
        expect(timing.fcp, "the hero painted").toBeGreaterThan(0);
        expect(timing.iframeStart, "the tour iframe was requested").toBeGreaterThan(0);
        expect(timing.iframeStart, "the tour waits for the hero to paint").toBeGreaterThanOrEqual(
            timing.fcp,
        );
    });
});
