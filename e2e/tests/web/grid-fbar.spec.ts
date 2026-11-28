import type { Page } from "@playwright/test";
import { FMT, GRID } from "../../src/contract/testids";
import { APP_ROUTES, expect, pending, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-FBAR, on the `orders` harness fixture: E2 holds =C2*D2, and
// the defined name Units covers C2:C10.

async function openGrid(page: Page): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid("orders"));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

async function typeInNameBox(grid: SheetGrid, text: string): Promise<void> {
    await grid.nameBox.click();
    await grid.page.keyboard.press("ControlOrMeta+A");
    await grid.page.keyboard.type(text);
    await grid.page.keyboard.press("Enter");
}

surface("GRID-FBAR", () => {
    test("GRID-FBAR-01 a formula cell shows its formula in coloured tokens", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("E2");
        await expect(grid.formulaBar).toHaveText("=C2*D2");
        await expect(grid.cell("E2")).not.toHaveText("=C2*D2");
        await grid.expectValue("E2", /^[$\d,.]+$/);
        const colour = (ref: string) =>
            grid.formulaBar
                .getByText(ref, { exact: true })
                .evaluate((n) => getComputedStyle(n).color);
        expect(await colour("C2")).not.toBe(await colour("D2"));
    });

    test("GRID-FBAR-02 a value cell shows the raw value", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("G3", "1240");
        await grid.select("G3");
        await expect(grid.formulaBar).toHaveText("1240");
        await grid.select("A1");
        await expect(grid.formulaBar).toHaveText(await grid.value("A1"));
    });

    test("GRID-FBAR-03 a range shows in the name box", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.selectRange("B2", "D5");
        await expect(grid.nameBox).toHaveText("B2:D5");
    });

    test("GRID-FBAR-04 a grid set up without a formula bar has none", async ({ page }) => {
        pending("FMT-FORMAT");
        await page.goto(APP_ROUTES.harnessFormat("format"));
        const target = new SheetGrid(tid(page, FMT.format.target));
        await target.ready();
        await expect(target.root.getByTestId(GRID.formulaBar)).toHaveCount(0);
        await expect(tid(page, FMT.format.yours).getByTestId(GRID.formulaBar)).toBeVisible();
    });

    test("GRID-FBAR-05 an address typed in the name box jumps to it", async ({ page }) => {
        const grid = await openGrid(page);
        await typeInNameBox(grid, "H40");
        await grid.expectSelection("H40");
        await expect(grid.cell("H40")).toBeInViewport();
        await page.keyboard.type("9");
        await page.keyboard.press("Enter");
        await grid.expectValue("H40", "9");
    });

    test("GRID-FBAR-06 a range or a defined name in the name box selects it", async ({ page }) => {
        const grid = await openGrid(page);
        await typeInNameBox(grid, "B2:C4");
        await grid.expectSelection("B2:C4");
        await typeInNameBox(grid, "Units");
        await grid.expectSelection("C2:C10");
        await typeInNameBox(grid, "Picked");
        await grid.expectSelection("C2:C10");
        await typeInNameBox(grid, "B2:C4");
        await typeInNameBox(grid, "Picked");
        await grid.expectSelection("C2:C10");
        await typeInNameBox(grid, "No such name");
        await expect(grid.root.getByRole("alert")).toContainText("No such name");
        await grid.expectSelection("C2:C10");
    });
});
