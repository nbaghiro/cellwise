import type { Page } from "@playwright/test";
import { SITE } from "../../src/contract/testids";
import { box, expect, openHome, STORAGE, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-PREVIEW. The preview is drawn in the page on the real grid
// and engine, scaled into the window frame. It posts { cwTour: stage } on the window at each stage
// (0 library, 1 unit, 2 exercise, 3 badges).

const ANSWER = '=SUMIF(A2:A8,"North",C2:C8)';

const frame = (page: Page) => tid(page, SITE.previewFrame);
const app = (page: Page) => frame(page).locator(":scope > *").first();

/** Records the tour's stage messages on the page. */
async function recordStages(page: Page): Promise<void> {
    await page.addInitScript(() => {
        if (window !== window.top) return;
        const stages: number[] = [];
        window.tourStages = stages;
        addEventListener("message", (event: MessageEvent<unknown>) => {
            const data = event.data;
            if (data && typeof data === "object" && "cwTour" in data) {
                stages.push(Number(data.cwTour));
            }
        });
    });
}

const stages = (page: Page) => page.evaluate(() => window.tourStages ?? []);

/** Moves the clock on in small steps until the check passes. */
async function runUntil(page: Page, check: () => Promise<boolean>, limit = 60_000): Promise<void> {
    for (let spent = 0; spent <= limit; spent += 100) {
        if (await check()) return;
        await page.clock.runFor(100);
    }
    throw new Error(`Not reached within ${String(limit)} ms of page time`);
}

surface("SITE-PREVIEW", () => {
    test("SITE-PREVIEW-01 a flat window shows the app preview, hidden from readers", async ({
        page,
    }) => {
        await openHome(page);
        const preview = tid(page, SITE.preview);
        await expect(preview).toBeVisible();
        await expect(preview).toContainText("cellwise");
        await expect(app(page)).toBeVisible();
        await expect(app(page)).toHaveAttribute("aria-hidden", "true");
        await expect(app(page)).toHaveAttribute("inert", "");
        await expect(page.locator("iframe")).toHaveCount(0);
    });

    test("SITE-PREVIEW-02 the tour runs library, unit, an exercise and badges, then loops", async ({
        page,
    }) => {
        await recordStages(page);
        await openHome(page);
        const typed = () =>
            app(page).evaluate(
                (el, answer) => (el as HTMLElement).innerText.includes(answer),
                ANSWER,
            );
        const seen = async (list: number[]) => {
            const got = await stages(page);
            return list.every((stage, i) => got[i] === stage);
        };
        await runUntil(page, () => seen([0, 1, 2]));
        await runUntil(page, typed);
        await runUntil(page, () => seen([0, 1, 2, 3]));
        await runUntil(page, () => seen([0, 1, 2, 3, 0]));
    });

    test("SITE-PREVIEW-03 nothing in the preview takes focus", async ({ page }) => {
        await openHome(page);
        const features = tid(page, SITE.features);
        for (let i = 0; i < 60; i++) {
            await page.keyboard.press("Tab");
            const where = await page.evaluate(
                ([previewId, featuresId]) => {
                    const active = document.activeElement;
                    const preview = document.querySelector(`[data-testid="${previewId}"]`);
                    const section = document.querySelector(`[data-testid="${featuresId}"]`);
                    const past =
                        !!active &&
                        !!section &&
                        (section.contains(active) ||
                            Boolean(
                                section.compareDocumentPosition(active) &
                                Node.DOCUMENT_POSITION_FOLLOWING,
                            ));
                    return { inPreview: !!active && !!preview?.contains(active), past };
                },
                [SITE.preview, SITE.features] as const,
            );
            expect(where.inPreview, `Tab ${String(i + 1)}`).toBe(false);
            if (where.past) break;
        }
        await expect(features.locator(":focus")).toHaveCount(1);
    });

    test("SITE-PREVIEW-04 the preview scales to the frame width", async ({ page }) => {
        await openHome(page);
        const fits = async () => {
            const inner = await box(app(page));
            const outer = await box(frame(page));
            return Math.abs(inner.width - outer.width) <= 1;
        };
        await expect.poll(fits).toBe(true);
        const size = page.viewportSize();
        if (size)
            await page.setViewportSize({
                width: Math.round(size.width * 0.75),
                height: size.height,
            });
        await expect.poll(fits).toBe(true);
    });

    test("SITE-PREVIEW-05 four earned badges float at the edges, hidden from readers", async ({
        page,
    }) => {
        await openHome(page);
        const floats = tid(page, SITE.floats);
        await expect(floats).toHaveAttribute("aria-hidden", "true");
        await expect(floats.locator(":scope > *")).toHaveCount(4);
        if ((page.viewportSize()?.width ?? 0) > 1000) {
            await expect(floats).toBeVisible();
            await expect(floats.locator("svg")).toHaveCount(4);
        } else {
            await expect(floats).toBeHidden();
        }
    });

    test("SITE-PREVIEW-06 with reduced motion the tour shows a still library", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await recordStages(page);
        await openHome(page);
        await expect(app(page)).toBeVisible();
        await page.clock.runFor(20_000);
        expect((await stages(page)).filter((stage) => stage > 0)).toEqual([]);
    });

    test("SITE-PREVIEW-07 the tour never writes to the visitor's progress", async ({ page }) => {
        await recordStages(page);
        await openHome(page);
        await runUntil(page, async () => (await stages(page)).includes(3));
        await page.clock.runFor(1000);
        const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE.progress);
        expect(stored).toBeNull();
    });
});
