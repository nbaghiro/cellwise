import type { Page } from "@playwright/test";
import { GRID, SITE } from "../../src/contract/testids";
import {
    cellParts,
    expect,
    isPhone,
    openHome,
    SheetGrid,
    STILL,
    LEGACY_PROGRESS,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-TRY. Copy and values from site/kit.js KIT.subtotal.

const EMPTY = "D2 is empty. Select it and type = to start a formula.";
const TYPED =
    "That's a typed number. If the price changes it won't follow. Write a formula that reads B2 and C2.";
const WRONG = "D2 shows $16.50. Multiply the price in B2 by the quantity in C2.";
const RIGHT = "Right: $54.00.";

const status = (page: Page) => tid(page, SITE.tryStatus);

async function openTry(page: Page): Promise<SheetGrid> {
    await openHome(page);
    const grid = new SheetGrid(tid(page, SITE.try));
    await grid.root.scrollIntoViewIfNeeded();
    await grid.ready();
    return grid;
}

/** Points at B2 and C2 with the mouse while typing, as the task says. */
async function solveByPointing(grid: SheetGrid): Promise<void> {
    await grid.select("D2");
    await grid.type("=");
    await grid.cell("B2").click();
    await grid.type("*");
    await grid.cell("C2").click();
    await grid.commit();
}

async function expectPassed(page: Page, grid: SheetGrid): Promise<void> {
    await expect(status(page)).toContainText(RIGHT);
    await expect(tid(page, SITE.tryContinue)).toHaveText("Keep going");
    await grid.expectValue("D2", "$54.00");
    await grid.expectMark("D2", "ok");
}

async function expectNotPassed(page: Page, grid: SheetGrid): Promise<void> {
    await expect(status(page)).not.toContainText(RIGHT);
    await expect(tid(page, SITE.tryContinue)).toHaveCount(0);
    await expect(grid.cell("D2")).not.toHaveAttribute("data-state", "ok");
}

surface("SITE-TRY", () => {
    test.use(STILL);

    test("SITE-TRY-01 the try-it shows the task beside a sheet with D2 as the goal", async ({
        page,
    }) => {
        const grid = await openTry(page);
        const section = tid(page, SITE.try);
        await expect(section).toContainText("Try one");
        await expect(section.getByRole("heading", { level: 2 })).toHaveText(
            "This is a real exercise",
        );
        await expect(section).toContainText("Formulas, exercise 1");
        await expect(section.getByRole("heading", { level: 3 })).toHaveText("Subtotal for one row");
        await expect(section).toContainText(
            "In D2, multiply the price by the quantity. Type =, click B2, type *, click C2 and press Enter.",
        );
        await expect(tid(section, SITE.tryGrid)).toBeVisible();
        await grid.expectMark("D2", "target");
        await grid.expectValue("A2", "Notebook");
        await grid.expectValue("B2", "$4.50");
        await grid.expectValue("C2", "12");
        await grid.expectValue("D1", "Subtotal");
    });

    test("SITE-TRY-02 the first status says D2 is empty", async ({ page }) => {
        await openTry(page);
        await expect(status(page)).toHaveText(EMPTY);
    });

    test("SITE-TRY-03 a typed 54 is caught", async ({ page }) => {
        const grid = await openTry(page);
        await grid.enter("D2", "54");
        await expect(status(page)).toHaveText(TYPED);
        await expectNotPassed(page, grid);
    });

    test("SITE-TRY-04 the wrong formula says what D2 shows", async ({ page }) => {
        const grid = await openTry(page);
        await grid.enter("D2", "=B2+C2");
        await expect(status(page)).toHaveText(WRONG);
        await grid.expectValue("D2", "$16.50");
        await expectNotPassed(page, grid);
    });

    test("SITE-TRY-05 pointing at B2 and C2 passes with the badge and Keep going", async ({
        page,
    }) => {
        const grid = await openTry(page);
        await solveByPointing(grid);
        await expectPassed(page, grid);
        await expect(status(page).locator("svg").first()).toBeVisible();
        await grid.expectRaw("D2", "=B2*C2");
    });

    test("SITE-TRY-06 editing D2 after passing keeps the pass", async ({ page }) => {
        const grid = await openTry(page);
        await solveByPointing(grid);
        await expectPassed(page, grid);
        await grid.enter("D2", "54");
        await expect(status(page)).toContainText(RIGHT);
        await expect(tid(page, SITE.tryContinue)).toBeVisible();
    });

    test("SITE-TRY-07 on a phone a tap on D2 and the keyboard solve it", async ({ page }) => {
        test.skip(!isPhone(page), "Phone width only");
        const grid = await openTry(page);
        await grid.cell("D2").tap();
        await expect(grid.nameBox).toHaveText("D2");
        await grid.type("=");
        // The on-screen keyboard needs a focused text field.
        expect(
            await page.evaluate(() => {
                const el = document.activeElement;
                return (
                    el instanceof HTMLInputElement ||
                    el instanceof HTMLTextAreaElement ||
                    (el instanceof HTMLElement && el.isContentEditable)
                );
            }),
        ).toBe(true);
        await grid.type("B2*C2");
        await grid.commit();
        await expectPassed(page, grid);
    });

    test("SITE-TRY-08 the keyboard alone reaches D2 and solves it", async ({ page }) => {
        const grid = await openTry(page);
        await page.evaluate(() => {
            scrollTo(0, 0);
        });
        let inGrid = false;
        for (let i = 0; i < 120 && !inGrid; i++) {
            await page.keyboard.press("Tab");
            inGrid = await grid.root.evaluate((el) => el.contains(document.activeElement));
        }
        expect(inGrid, "Tab reaches the try-it grid").toBe(true);
        const from = cellParts((await grid.nameBox.innerText()).trim());
        const to = cellParts("D2");
        const steps: string[] = [
            ...Array<string>(Math.max(0, to.col - from.col)).fill("ArrowRight"),
            ...Array<string>(Math.max(0, from.col - to.col)).fill("ArrowLeft"),
            ...Array<string>(Math.max(0, to.row - from.row)).fill("ArrowDown"),
            ...Array<string>(Math.max(0, from.row - to.row)).fill("ArrowUp"),
        ];
        for (const key of steps) await page.keyboard.press(key);
        await expect(grid.nameBox).toHaveText("D2");
        await grid.type("=B2*C2");
        await grid.commit();
        await expectPassed(page, grid);
    });

    test("SITE-TRY-09 an unfinished formula shows an error and doesn't pass", async ({ page }) => {
        const grid = await openTry(page);
        await grid.enter("D2", "=B2*");
        await expect(grid.cell("D2")).toHaveText(/^#[A-Z0-9/!?]+$/);
        await expect(status(page)).toContainText(/isn't finished/);
        await expectNotPassed(page, grid);
    });

    test("SITE-TRY-10 a #NAME? formula or plain text is explained", async ({ page }) => {
        const grid = await openTry(page);
        await grid.enter("D2", "=B2*Price");
        await grid.expectValue("D2", "#NAME?");
        await expect(status(page)).toContainText("D2");
        await expect(status(page)).not.toHaveText(EMPTY);
        await expectNotPassed(page, grid);
        const named = (await status(page).innerText()).trim();

        await grid.enter("D2", "total");
        await grid.expectValue("D2", "total");
        await expect(status(page)).toContainText("D2");
        await expect(status(page)).not.toHaveText(named);
        await expectNotPassed(page, grid);
    });

    test("SITE-TRY-11 a reload starts the try-it fresh", async ({ page }) => {
        const grid = await openTry(page);
        await solveByPointing(grid);
        await expectPassed(page, grid);
        await page.reload();
        const fresh = new SheetGrid(tid(page, SITE.try));
        await fresh.ready();
        await expect(status(page)).toHaveText(EMPTY);
        await fresh.expectValue("D2", "");
        await fresh.expectMark("D2", "target");
        await expect(tid(page, SITE.tryContinue)).toHaveCount(0);
        const keys = await page.evaluate(() => Object.keys(localStorage));
        expect(keys.filter((key) => key.startsWith("cellwise.progress"))).toEqual([]);
        expect(keys).not.toContain(LEGACY_PROGRESS);
        await expect(tid(page, SITE.try).getByTestId(GRID.root)).toHaveCount(1);
    });
});
