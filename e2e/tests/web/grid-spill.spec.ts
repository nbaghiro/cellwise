import type { Page } from "@playwright/test";
import { APP_ROUTES, expect, SheetGrid, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-SPILL, on the `blank` harness fixture.

async function openGrid(page: Page): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid("blank"));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const barColour = (grid: SheetGrid) =>
    grid.formulaBar.evaluate((node) => getComputedStyle(node).color);

surface("GRID-SPILL", () => {
    test("GRID-SPILL-01 a spilling formula fills the cells below from one formula", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("A2", "=SEQUENCE(5)");
        for (let n = 1; n <= 5; n++) await grid.expectValue(`A${String(n + 1)}`, String(n));
        await grid.expectValue("A7", "");
        await grid.select("A2");
        await page.keyboard.press("Delete");
        for (let r = 2; r <= 6; r++) await grid.expectValue(`A${String(r)}`, "");
    });

    test("GRID-SPILL-02 a value in the way gives #SPILL!", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("A4", "x");
        await grid.enter("A2", "=SEQUENCE(5)");
        await grid.expectValue("A2", "#SPILL!");
        await grid.expectValue("A3", "");
        await grid.expectValue("A4", "x");
    });

    test("GRID-SPILL-03 the A2# reference sums the whole spill and follows its size", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("A2", "=SEQUENCE(5)");
        await grid.enter("C1", "=SUM(A2#)");
        await grid.expectValue("C1", "15");
        await grid.enter("A2", "=SEQUENCE(6)");
        await grid.expectValue("C1", "21");
        await grid.expectValue("A7", "6");
    });

    test("GRID-SPILL-04 a spilled cell shows the formula greyed in the formula bar", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("A2", "=SEQUENCE(5)");
        await grid.select("A2");
        await expect(grid.formulaBar).toHaveText("=SEQUENCE(5)");
        const source = await barColour(grid);
        await grid.select("A4");
        await expect(grid.formulaBar).toHaveText("=SEQUENCE(5)");
        expect(await barColour(grid)).not.toBe(source);
    });

    test("GRID-SPILL-05 typing into a spilled cell blocks the spill", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("A2", "=SEQUENCE(5)");
        await grid.expectValue("A4", "3");
        await grid.enter("A4", "x");
        await grid.expectValue("A2", "#SPILL!");
        await grid.expectValue("A4", "x");
        await grid.select("A4");
        await page.keyboard.press("Delete");
        await grid.expectValue("A2", "1");
        await grid.expectValue("A4", "3");
    });
});
