import type { Page } from "@playwright/test";
import { ATTR, GRID } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-SHEETS, on the `two-sheets` harness fixture: Sheet1 opens
// first, and Prices has Item and Price in A1:B1 with 4.5 in B2.

async function openGrid(page: Page): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid("two-sheets"));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const tab = (grid: SheetGrid, name: string) => item(grid.root, GRID.sheetTab, ATTR.value, name);

surface("GRID-SHEETS", () => {
    test("GRID-SHEETS-01 the sheet tabs show with the active one marked", async ({ page }) => {
        const grid = await openGrid(page);
        await expect(tab(grid, "Sheet1")).toBeVisible();
        await expect(tab(grid, "Prices")).toBeVisible();
        await expect(tab(grid, "Sheet1")).toHaveAttribute("aria-selected", "true");
        await expect(tab(grid, "Prices")).toHaveAttribute("aria-selected", "false");
    });

    test("GRID-SHEETS-02 the second tab shows its cells and the name box keeps working", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await tab(grid, "Prices").click();
        await expect(tab(grid, "Prices")).toHaveAttribute("aria-selected", "true");
        await grid.expectValue("B1", "Price");
        await grid.expectRaw("B2", "4.5");
        await grid.select("C3");
        await grid.expectSelection("C3");
        await grid.selectRange("A1", "B2");
        await grid.expectSelection("A1:B2");
    });

    test("GRID-SHEETS-03 a formula reads a cell on the other sheet", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("C2", "=Prices!B2*2");
        await grid.expectValue("C2", "9");
    });

    test("GRID-SHEETS-04 pointing at another sheet while editing inserts a sheet reference", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("D2");
        await grid.type("=");
        await tab(grid, "Prices").click();
        await grid.cell("B2").click();
        await expect(grid.editor).toHaveValue("=Prices!B2");
        await grid.commit();
        await expect(tab(grid, "Sheet1")).toHaveAttribute("aria-selected", "true");
        await grid.expectValue("D2", "4.5");
        await grid.expectRaw("D2", "=Prices!B2");
    });

    test("GRID-SHEETS-05 changing the source sheet updates the dependent formula", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("C2", "=Prices!B2*2");
        await tab(grid, "Prices").click();
        await grid.enter("B2", "5");
        await tab(grid, "Sheet1").click();
        await grid.expectValue("C2", "10");
    });

    test("GRID-SHEETS-06 a reference to a missing sheet is #REF!", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("C2", "=Nowhere!A1");
        await grid.expectValue("C2", "#REF!");
    });
});
