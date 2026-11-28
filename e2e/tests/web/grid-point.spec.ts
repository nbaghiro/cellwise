import type { Page } from "@playwright/test";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, SheetGrid, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-POINT, on the `orders` harness fixture.

async function openGrid(page: Page): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid("orders"));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const boxColour = (grid: SheetGrid, index: number) =>
    grid.refBoxes.nth(index).evaluate((n) => getComputedStyle(n).borderTopColor);

surface("GRID-POINT", () => {
    test("GRID-POINT-01 typing = then clicking a cell inserts its reference in point mode", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("G2");
        await grid.type("=");
        await grid.cell("B2").click();
        await expect(grid.editor).toHaveValue("=B2");
        await expect(grid.mode).toHaveText("Point");
        await expect(grid.refBoxes).toHaveCount(1);
        const box = await grid.refBoxes.first().boundingBox();
        const cell = await grid.cell("B2").boundingBox();
        expect(Math.abs((box?.x ?? 0) - (cell?.x ?? 99))).toBeLessThanOrEqual(2);
    });

    test("GRID-POINT-02 dragging after an operator inserts a range in the next colour", async ({
        page,
        isMobile,
    }) => {
        test.skip(isMobile, "Dragging with a mouse is a desktop journey");
        const grid = await openGrid(page);
        await grid.select("G2");
        await grid.type("=");
        await grid.cell("B2").click();
        await grid.type("+");
        await grid.dragRange("C2", "C5");
        await expect(grid.editor).toHaveValue("=B2+C2:C5");
        await expect(grid.refBoxes).toHaveCount(2);
        expect(await boxColour(grid, 1)).not.toBe(await boxColour(grid, 0));
    });

    test("GRID-POINT-03 shift-click extends the last pointed reference to a range", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("G2");
        await grid.type("=SUM(");
        await grid.cell("C2").click();
        await grid.cell("C6").click({ modifiers: ["Shift"] });
        await expect(grid.editor).toHaveValue("=SUM(C2:C6");
        await expect(grid.mode).toHaveText("Point");
    });

    test("GRID-POINT-04 F4 on Windows and Cmd+T on a Mac cycle the dollar signs", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        for (const os of ["win", "mac"] as Os[]) {
            await grid.select("G2");
            await grid.type("=B2");
            for (const expected of ["=$B$2", "=B$2", "=$B2", "=B2"]) {
                await grid.press("cycleRef", os);
                await expect(grid.editor).toHaveValue(expected);
            }
            await grid.cancel();
        }
    });

    test("GRID-POINT-05 typing after pointing ends point mode", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("G2");
        await grid.type("=");
        await grid.cell("B2").click();
        await expect(grid.mode).toHaveText("Point");
        await grid.type("*");
        await expect(grid.mode).toHaveText("Edit");
        await expect(grid.editor).toHaveValue("=B2*");
    });

    test("GRID-POINT-06 the formula bar colours each reference like its box", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("G2");
        await grid.type("=");
        await grid.cell("B2").click();
        await grid.type("+");
        await grid.cell("C3").click();
        await expect(grid.formulaBar).toHaveText("=B2+C3");
        const tokenColour = (ref: string) =>
            grid.formulaBar
                .getByText(ref, { exact: true })
                .evaluate((n) => getComputedStyle(n).color);
        expect(await tokenColour("B2")).toBe(await boxColour(grid, 0));
        expect(await tokenColour("C3")).toBe(await boxColour(grid, 1));
        expect(await tokenColour("B2")).not.toBe(await tokenColour("C3"));
    });
});
