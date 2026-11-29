import type { Page } from "@playwright/test";
import { GRID, HARNESS, NOTFOUND } from "../../src/contract/testids";
import { APP_ROUTES, expect, pending, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-HARNESS. Runs in web-build, against the production build. In
// production the harness paths are unknown app paths, so they need an account like any other.

async function expectNoHarness(page: Page, path: string): Promise<void> {
    await page.goto(path);
    await expect(tid(page, NOTFOUND.root)).toBeVisible();
    await expect(tid(page, HARNESS.grid)).toHaveCount(0);
    await expect(tid(page, HARNESS.format)).toHaveCount(0);
    await expect(tid(page, GRID.root)).toHaveCount(0);
}

test.describe("X-HARNESS Dev harness routes stay out of production builds", () => {
    pending("X-HARNESS");
    test.use({ account: "free" });

    test("X-HARNESS-01 the grid harness shows the not-found screen", async ({ page }) => {
        await expectNoHarness(page, APP_ROUTES.harnessGrid("orders"));
    });

    test("X-HARNESS-02 the format harness shows the not-found screen", async ({ page }) => {
        await expectNoHarness(page, APP_ROUTES.harnessFormat("guided"));
    });
});
