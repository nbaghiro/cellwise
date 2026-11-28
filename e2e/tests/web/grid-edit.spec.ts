import type { Page } from "@playwright/test";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, SheetGrid, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-EDIT, on the grid harness. Most journeys start on `blank`.
// In `locked`, C4 is locked and holds 100, and B2:D6 around it are unlocked.

async function openGrid(page: Page, fixture = "blank"): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid(fixture));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

surface("GRID-EDIT", () => {
    test("GRID-EDIT-01 typing a value and Enter writes it and moves down", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("B2");
        await grid.type("42");
        await expect(grid.editor).toBeVisible();
        await grid.commit("Enter");
        await grid.expectValue("B2", "42");
        await grid.expectSelection("B3");
    });

    test("GRID-EDIT-02 Tab, Shift+Tab and Shift+Enter commit and move right, left and up", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("B2");
        await grid.type("1");
        await grid.commit("Tab");
        await grid.expectSelection("C2");
        await grid.type("2");
        await grid.commit("Shift+Tab");
        await grid.expectSelection("B2");
        await grid.type("3");
        await grid.commit("Shift+Enter");
        await grid.expectSelection("B1");
        await grid.expectValue("B2", "3");
        await grid.expectValue("C2", "2");
    });

    test("GRID-EDIT-03 Escape cancels the edit and keeps the old value", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("B2", "5");
        await grid.select("B2");
        await grid.type("9");
        await grid.cancel();
        await expect(grid.editor).toBeHidden();
        await grid.expectValue("B2", "5");
        await grid.expectSelection("B2");
    });

    test("GRID-EDIT-04 F2 on Windows and Ctrl+U on a Mac open the formula with the caret at the end", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("A1", "4");
        await grid.enter("B1", "=A1*2");
        for (const os of ["win", "mac"] as Os[]) {
            await grid.select("B1");
            await grid.press("edit", os);
            await expect(grid.editor).toHaveValue("=A1*2");
            await expect(grid.mode).toHaveText("Edit");
            const caret = await grid.editor.evaluate((node) =>
                node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement
                    ? node.selectionStart
                    : -1,
            );
            expect(caret).toBe(5);
            await grid.cancel();
            await expect(grid.mode).toHaveText("Ready");
        }
    });

    test("GRID-EDIT-05 double-clicking a cell opens the editor", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("C3", "hello");
        await grid.cell("C3").dblclick();
        await expect(grid.editor).toBeVisible();
        await expect(grid.editor).toHaveValue("hello");
        await expect(grid.mode).toHaveText("Edit");
    });

    test("GRID-EDIT-06 a lower-case formula with an open bracket is tidied on commit", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        for (const [addr, n] of [
            ["B2", "1"],
            ["B3", "2"],
            ["B4", "3"],
            ["B5", "4"],
        ] as const)
            await grid.enter(addr, n);
        await grid.enter("C1", "=sum(b2:b5");
        await grid.expectRaw("C1", "=SUM(B2:B5)");
        await grid.expectValue("C1", "10");
    });

    test("GRID-EDIT-07 clicking another cell commits a plain value", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("A1");
        await grid.type("abc");
        await grid.cell("C3").click();
        await grid.expectValue("A1", "abc");
        await grid.expectSelection("C3");
        await expect(grid.editor).toBeHidden();
    });

    test("GRID-EDIT-08 clicking outside the grid commits the edit", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("A1");
        await grid.type("xyz");
        const box = await grid.root.boundingBox();
        if (!box) throw new Error("The grid isn't visible");
        await page.mouse.click(box.x + box.width / 2, Math.max(1, box.y - 8));
        await expect(grid.editor).toBeHidden();
        await grid.expectValue("A1", "xyz");
    });

    test("GRID-EDIT-09 Delete clears a selection and Backspace a cell, skipping locked ones", async ({
        page,
    }) => {
        const grid = await openGrid(page, "locked");
        await grid.enter("B3", "1");
        await grid.enter("B4", "2");
        await grid.enter("D4", "3");
        await grid.selectRange("B3", "D4");
        await page.keyboard.press("Delete");
        await grid.expectValue("B3", "");
        await grid.expectValue("B4", "");
        await grid.expectValue("D4", "");
        await grid.expectValue("C4", "100");

        await grid.enter("B5", "7");
        await grid.select("B5");
        await page.keyboard.press("Backspace");
        await grid.expectValue("B5", "");
        await expect(grid.editor).toBeHidden();
    });
});
