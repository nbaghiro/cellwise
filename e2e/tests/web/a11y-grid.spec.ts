import type { Page } from "@playwright/test";
import { ATTR, GRID, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, SheetGrid, surface, test, tid } from "../../src/support";
import { IDS } from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-GRID. The sheet is step 1 of Lock it with $
// (.scratchpad/simple/lt-learn.js, LA_ORDER_SHEET): B2 is a locked price of $4.50, C2 a locked
// quantity of 12, and D2 the target cell for =B2*C2, which shows $54.00.

async function openSheet(page: Page) {
    await signIn(page, test.info(), { plan: "pro" });
    await page.goto(APP_ROUTES.exercise(IDS.pro));
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.focus();
    return grid;
}

surface("A11Y-GRID", () => {
    test("A11Y-GRID-01 the grid exposes grid, row, cell and header roles with a label", async ({
        page,
    }) => {
        const grid = await openSheet(page);
        const body = grid.body;
        await expect(body).toHaveAttribute("role", "grid");
        await expect(body).toHaveAccessibleName(/\S/);
        expect((await body.getAttribute("aria-label")) ?? "").toMatch(/sheet/i);
        await expect(body.getByRole("row").first()).toBeVisible();
        await expect(grid.cell("D2")).toHaveAttribute("role", "gridcell");
        await expect(body.getByRole("columnheader", { name: "D" })).toBeVisible();
        await expect(body.getByRole("rowheader", { name: "2" })).toBeVisible();
    });

    test("A11Y-GRID-02 the active cell is announced with its value or formula", async ({
        page,
    }) => {
        const grid = await openSheet(page);
        const announcer = tid(grid.root, GRID.announcer);
        await expect(announcer).toHaveAttribute("aria-live", "polite");

        await grid.type("=B2*C2");
        await grid.commit();
        await page.keyboard.press("ArrowUp");
        const id = await grid.cell("D2").getAttribute("id");
        expect(id).toBeTruthy();
        await expect(grid.body).toHaveAttribute("aria-activedescendant", id ?? "");
        await expect(announcer).toHaveText(/^D2, formula, =B2\*C2, \$54\.00$/);

        await page.keyboard.press("ArrowLeft");
        const c2 = await grid.cell("C2").getAttribute("id");
        await expect(grid.body).toHaveAttribute("aria-activedescendant", c2 ?? "");
        await expect(announcer).toHaveText(/^C2, 12/);
    });

    test("A11Y-GRID-03 target cells and marks are announced in words", async ({ page }) => {
        const grid = await openSheet(page);
        await grid.expectMark("D2", "target");
        await expect(grid.cell("D2")).toHaveAccessibleName(/to do/);

        await grid.type("=B2+C2");
        await grid.commit();
        await expect(grid.cell("D2")).toHaveAccessibleName(/needs a fix/);

        await grid.enter("D2", "=B2*C2");
        await grid.expectMark("D2", "ok");
        await expect(grid.cell("D2")).toHaveAccessibleName(/correct/);
    });

    test("A11Y-GRID-04 a locked cell is read-only and says so when typed into", async ({
        page,
    }) => {
        const grid = await openSheet(page);
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        await grid.expectSelection("B2");
        await expect(grid.cell("B2")).toHaveAttribute("aria-readonly", "true");
        await page.keyboard.type("5");
        await expect(tid(grid.root, GRID.announcer)).toContainText(/locked/i);
        await grid.expectValue("B2", "$4.50");
    });

    test("A11Y-GRID-05 the editor is labelled with the cell it edits", async ({ page }) => {
        const grid = await openSheet(page);
        await grid.expectSelection("D2");
        await page.keyboard.type("=");
        await expect(grid.editor).toBeVisible();
        await expect(grid.editor).toHaveAccessibleName("Editing D2");
        await grid.cancel();
    });

    test("A11Y-GRID-06 the footer feedback is a polite live region", async ({ page }) => {
        const grid = await openSheet(page);
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute("aria-live", "polite");
        await grid.type("=B2*C2");
        await grid.commit();
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toHaveAttribute("aria-live", "polite");
    });
});
