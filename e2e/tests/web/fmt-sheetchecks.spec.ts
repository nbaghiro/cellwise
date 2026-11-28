import type { Locator, Page } from "@playwright/test";
import { ATTR, PLAYER, RIBBON } from "../../src/contract/testids";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-SHEETCHECKS. The sheet-checks sample has one step per journey,
// in journey order, on the reference's orders sheet: A1:E9 (Order, Region, Rep, Amount, Size), with
// regions North, West, East, South, North, West, East, South in B2:B9 and amounts 420, 1280, 315,
// 760, 2140, 95, 640, 1875 in D2:D9. F2:F9 is an empty input column. The tools these checks need
// aren't designed yet, so the journeys reach them by their Excel names.

async function open(page: Page, journey: number): Promise<SheetGrid> {
    const step = journey - 1;
    await page.goto(`${APP_ROUTES.harnessFormat("sheet-checks")}?step=${String(step)}`);
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.ready();
    return grid;
}

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

/** A ribbon button by its Excel name, on the named tab. */
async function ribbon(page: Page, tab: string, name: string): Promise<Locator> {
    await item(page, RIBBON.tab, ATTR.value, tab).click();
    return tid(page, RIBBON.root).getByRole("button", { name, exact: true });
}

async function expectPass(page: Page): Promise<void> {
    await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
}

surface("FMT-SHEETCHECKS", () => {
    test("FMT-SHEETCHECKS-01 a list validation rule passes and rejects values outside it", async ({
        page,
    }) => {
        const grid = await open(page, 1);
        await grid.selectRange("F2", "F9");
        await (await ribbon(page, "Data", "Data validation")).click();
        const dialog = page.getByRole("dialog", { name: "Data validation" });
        await dialog.getByRole("combobox", { name: "Allow" }).selectOption("List");
        await dialog.getByRole("textbox", { name: "Source" }).fill("Open,Closed");
        await dialog.getByRole("button", { name: "OK" }).click();
        await expectPass(page);

        await grid.enter("F2", "Pending");
        await expect(page.getByRole("alert")).toContainText("Open, Closed");
        await grid.expectValue("F2", "");
        await grid.enter("F2", "Open");
        await grid.expectValue("F2", "Open");
    });

    test("FMT-SHEETCHECKS-02 sorting by two columns passes the sort-state check", async ({
        page,
    }) => {
        const grid = await open(page, 2);
        await grid.select("A1");
        await (await ribbon(page, "Data", "Sort")).click();
        const dialog = page.getByRole("dialog", { name: "Sort" });
        await dialog.getByRole("combobox", { name: "Sort by" }).selectOption("Region");
        await dialog.getByRole("button", { name: "Add level" }).click();
        await dialog.getByRole("combobox", { name: "Then by" }).selectOption("Amount");
        await dialog
            .getByRole("combobox", { name: "Order" })
            .last()
            .selectOption("Largest to smallest");
        await dialog.getByRole("button", { name: "OK" }).click();
        await grid.expectValue("B2", "East");
        await grid.expectValue("D2", "640");
        await grid.expectValue("D3", "315");
        await grid.expectValue("B9", "West");
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-03 a column filter passes and hidden rows leave the visible totals", async ({
        page,
    }) => {
        const grid = await open(page, 3);
        await grid.select("A1");
        await grid.press("toggleFilter", await osOf(page));
        await grid.root.getByRole("button", { name: "Filter Region" }).click();
        const menu = page.getByRole("dialog", { name: "Filter Region" });
        await menu.getByRole("checkbox", { name: "Select all" }).uncheck();
        await menu.getByRole("checkbox", { name: "North" }).check();
        await menu.getByRole("button", { name: "OK" }).click();
        await expectPass(page);
        await expect(grid.cell("D3")).toBeHidden();
        await expect(grid.cell("D6")).toBeVisible();
        await grid.selectRange("D2", "D9");
        await expect(grid.aggregates).toContainText("Sum 2560");
    });

    test("FMT-SHEETCHECKS-04 a named range used in a formula passes the names check", async ({
        page,
    }) => {
        const grid = await open(page, 4);
        await grid.selectRange("D2", "D9");
        await (await ribbon(page, "Formulas", "Define name")).click();
        const dialog = page.getByRole("dialog", { name: "New name" });
        await dialog.getByRole("textbox", { name: "Name" }).fill("Amounts");
        await expect(dialog.getByRole("textbox", { name: "Refers to" })).toHaveValue("D2:D9");
        await dialog.getByRole("button", { name: "OK" }).click();
        await grid.enter("D10", "=SUM(Amounts)");
        await grid.expectValue("D10", "7525");
        await grid.expectRaw("D10", "=SUM(Amounts)");
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-05 protecting the sheet with inputs unlocked passes", async ({
        page,
    }) => {
        const grid = await open(page, 5);
        await grid.selectRange("F2", "F9");
        await (await ribbon(page, "Home", "Lock cell")).click();
        await (await ribbon(page, "Review", "Protect sheet")).click();
        await page
            .getByRole("dialog", { name: "Protect sheet" })
            .getByRole("button", { name: "OK" })
            .click();
        await expectPass(page);

        await grid.enter("F3", "Open");
        await grid.expectValue("F3", "Open");
        await grid.select("D2");
        await grid.type("9");
        await expect(page.getByRole("alert")).toContainText("protected");
        await grid.expectValue("D2", "420");
    });

    test("FMT-SHEETCHECKS-06 orientation, print area and fit to one page pass", async ({
        page,
    }) => {
        const grid = await open(page, 6);
        await (await ribbon(page, "Page Layout", "Landscape")).click();
        await grid.selectRange("A1", "E9");
        await (await ribbon(page, "Page Layout", "Set print area")).click();
        await (await ribbon(page, "Page Layout", "Fit to one page")).click();
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-07 a named table passes on its name, range and header", async ({
        page,
    }) => {
        const grid = await open(page, 7);
        await grid.selectRange("A1", "E9");
        await item(page, RIBBON.tab, ATTR.value, "Format").click();
        await item(page, RIBBON.action, ATTR.value, "table").click();
        const name = tid(page, RIBBON.root).getByRole("textbox", { name: "Table name" });
        await name.fill("Orders");
        await name.press("Enter");
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-08 the conditional formatting check passes in any order of steps", async ({
        page,
    }) => {
        const grid = await open(page, 8);
        await grid.selectRange("D2", "D9");
        await (await ribbon(page, "Format", "Colour scale")).click();
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "ok");
        await grid.selectRange("D2", "D9");
        await tid(page, RIBBON.threshold).fill("1000");
        await item(page, RIBBON.action, ATTR.value, "cf").click();
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-09 removing duplicates passes on the rows that remain", async ({
        page,
    }) => {
        const grid = await open(page, 9);
        const before = await grid.value("A2");
        await grid.select("A1");
        await (await ribbon(page, "Data", "Remove duplicates")).click();
        await page
            .getByRole("dialog", { name: "Remove duplicates" })
            .getByRole("button", { name: "OK" })
            .click();
        await expect(page.getByRole("status")).toContainText(/removed/);
        await grid.expectValue("A2", before);
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-10 Text to Columns passes on the new columns", async ({ page }) => {
        const grid = await open(page, 10);
        await grid.selectRange("A2", "A9");
        await (await ribbon(page, "Data", "Text to columns")).click();
        const dialog = page.getByRole("dialog", { name: "Text to columns" });
        await dialog.getByRole("checkbox", { name: "Comma" }).check();
        await dialog.getByRole("button", { name: "Finish" }).click();
        await expect(grid.cell("B2")).not.toBeEmpty();
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-11 a note on the right cell passes", async ({ page }) => {
        const grid = await open(page, 11);
        await grid.select("D6");
        await (await ribbon(page, "Review", "New note")).click();
        const note = page.getByRole("textbox", { name: "Note on D6" });
        await note.fill("Check with Dee");
        await grid.select("A1");
        await expectPass(page);
    });

    test("FMT-SHEETCHECKS-12 freezing the top row and first column passes outside exam tasks", async ({
        page,
    }) => {
        const grid = await open(page, 12);
        await grid.select("B2");
        await (await ribbon(page, "View", "Freeze panes")).click();
        await expectPass(page);
        await grid.cell("C8").hover();
        await page.mouse.wheel(300, 900);
        await expect(grid.cell("A1")).toBeInViewport();
    });
});
