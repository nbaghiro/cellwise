import type { Locator, Page } from "@playwright/test";
import { ATTR, GRID, RIBBON } from "../../src/contract/testids";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-TOOLS, on the grid harness with the small ribbon above the
// grid. Most journeys type their own data on `blank`; `orders` has Region, Rep, Units, Price and
// Revenue in A1:E1 and nine rows below. The tools aren't designed yet, so the journeys reach them
// by their Excel names.

async function openGrid(
    page: Page,
    cells: Record<string, string> = {},
    fixture = "blank",
): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid(fixture));
    const grid = new SheetGrid(page);
    await grid.ready();
    for (const [addr, text] of Object.entries(cells)) await grid.enter(addr, text);
    return grid;
}

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

async function ribbon(page: Page, tab: string, name: string): Promise<Locator> {
    await item(page, RIBBON.tab, ATTR.value, tab).click();
    return tid(page, RIBBON.root).getByRole("button", { name, exact: true });
}

async function expectSelected(grid: SheetGrid, inside: string[], outside: string[]) {
    for (const addr of inside)
        await expect(grid.cell(addr)).toHaveAttribute("aria-selected", "true");
    for (const addr of outside)
        await expect(grid.cell(addr)).not.toHaveAttribute("aria-selected", "true");
}

surface("GRID-TOOLS", () => {
    test("GRID-TOOLS-01 freeze panes at B2 keeps row 1 and column A in place", async ({ page }) => {
        const grid = await openGrid(page, {}, "orders");
        await grid.select("B2");
        await (await ribbon(page, "View", "Freeze panes")).click();
        await grid.cell("C6").hover();
        await page.mouse.wheel(900, 0);
        await expect(grid.cell("B5")).not.toBeInViewport();
        await expect(grid.cell("A5")).toBeInViewport();
        await page.mouse.wheel(0, 1200);
        await expect(grid.cell("M2")).not.toBeInViewport();
        await expect(grid.cell("M1")).toBeInViewport();
        await expect(grid.cell("A1")).toBeInViewport();
    });

    test("GRID-TOOLS-02 find and replace changes every match and says how many", async ({
        page,
    }) => {
        const grid = await openGrid(page, { A1: "N.", A2: "South", A3: "N. East", A4: "N." });
        await grid.select("A1");
        await page.keyboard.press("ControlOrMeta+H");
        const dialog = page.getByRole("dialog", { name: "Find and replace" });
        await dialog.getByRole("textbox", { name: "Find what" }).fill("N.");
        await dialog.getByRole("textbox", { name: "Replace with" }).fill("North");
        await dialog.getByRole("button", { name: "Replace all" }).click();
        await expect(dialog).toContainText("3 replacements");
        await grid.expectValue("A1", "North");
        await grid.expectValue("A3", "North East");
        await grid.expectValue("A4", "North");
        await grid.expectValue("A2", "South");
    });

    test("GRID-TOOLS-03 Go To Special selects only the blanks in a range", async ({ page }) => {
        const grid = await openGrid(page, { A1: "1", B1: "2", A2: "3", B3: "4" });
        await grid.selectRange("A1", "B3");
        await page.keyboard.press("F5");
        await page
            .getByRole("dialog", { name: "Go to" })
            .getByRole("button", { name: "Special" })
            .click();
        const special = page.getByRole("dialog", { name: "Go to special" });
        await special.getByRole("radio", { name: "Blanks" }).check();
        await special.getByRole("button", { name: "OK" }).click();
        await expectSelected(grid, ["B2", "A3"], ["A1", "B1", "A2", "B3"]);
    });

    test("GRID-TOOLS-04 remove duplicates says how many went and how many remain", async ({
        page,
    }) => {
        const grid = await openGrid(page, {
            A1: "Name",
            A2: "Ana",
            A3: "Ben",
            A4: "Ana",
            A5: "Cy",
            A6: "Ben",
        });
        await grid.selectRange("A1", "A6");
        await (await ribbon(page, "Data", "Remove duplicates")).click();
        await page
            .getByRole("dialog", { name: "Remove duplicates" })
            .getByRole("button", { name: "OK" })
            .click();
        const message = page.getByRole("status");
        await expect(message).toContainText("2 duplicate values removed");
        await expect(message).toContainText("3 unique values remain");
        await grid.expectValue("A2", "Ana");
        await grid.expectValue("A3", "Ben");
        await grid.expectValue("A4", "Cy");
        await grid.expectValue("A5", "");
    });

    test("GRID-TOOLS-05 text to columns splits Last, First on the comma", async ({ page }) => {
        const grid = await openGrid(page, { A1: "Lovelace, Ada", A2: "Hopper, Grace" });
        await grid.selectRange("A1", "A2");
        await (await ribbon(page, "Data", "Text to columns")).click();
        const dialog = page.getByRole("dialog", { name: "Text to columns" });
        await dialog.getByRole("checkbox", { name: "Comma" }).check();
        await dialog.getByRole("button", { name: "Finish" }).click();
        await grid.expectValue("A1", "Lovelace");
        await grid.expectValue("B1", /^\s?Ada$/);
        await grid.expectValue("A2", "Hopper");
        await grid.expectValue("B2", /^\s?Grace$/);
    });

    test("GRID-TOOLS-06 sorting from the ribbon reorders rows and a header filter hides rows", async ({
        page,
    }) => {
        const grid = await openGrid(page, {
            A1: "Name",
            B1: "Score",
            A2: "Cy",
            B2: "30",
            A3: "Ana",
            B3: "10",
            A4: "Ben",
            B4: "20",
        });
        await grid.select("B2");
        await (await ribbon(page, "Data", "Sort smallest to largest")).click();
        await grid.expectValue("A2", "Ana");
        await grid.expectValue("A3", "Ben");
        await grid.expectValue("A4", "Cy");

        await grid.select("A1");
        await grid.press("toggleFilter", await osOf(page));
        await grid.root.getByRole("button", { name: "Filter Name" }).click();
        const menu = page.getByRole("dialog", { name: "Filter Name" });
        await menu.getByRole("checkbox", { name: "Ben" }).uncheck();
        await menu.getByRole("button", { name: "OK" }).click();
        await expect(grid.cell("A3")).toBeHidden();
        await expect(item(grid.root, GRID.rowHeader, ATTR.value, "3")).toBeHidden();
        await expect(item(grid.root, GRID.rowHeader, ATTR.value, "2")).toBeVisible();
        await expect(item(grid.root, GRID.rowHeader, ATTR.value, "4")).toBeVisible();
    });

    test("GRID-TOOLS-07 a note shows a marker and its text", async ({ page }) => {
        const grid = await openGrid(page, { B2: "420" });
        await grid.select("B2");
        await (await ribbon(page, "Review", "New note")).click();
        await page.getByRole("textbox", { name: "Note on B2" }).fill("Check with Dee");
        await grid.select("D4");
        await expect(grid.cell("B2")).toHaveAttribute("aria-description", /Check with Dee/);
        await grid.cell("B2").hover();
        await expect(page.getByRole("tooltip")).toHaveText("Check with Dee");
        await grid.cell("D6").hover();
        await expect(page.getByRole("tooltip")).toBeHidden();
    });

    test("GRID-TOOLS-08 a checkbox cell toggles TRUE and FALSE and formulas follow", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("A1");
        await (await ribbon(page, "Insert", "Checkbox")).click();
        await grid.enter("B1", '=IF(A1,"Yes","No")');
        await grid.expectValue("B1", "No");
        const box = grid.cell("A1").getByRole("checkbox");
        await box.click();
        await expect(box).toBeChecked();
        await grid.expectValue("B1", "Yes");
        await grid.expectRaw("A1", "TRUE");
        await grid.cell("A1").getByRole("checkbox").click();
        await grid.expectValue("B1", "No");
        await grid.expectRaw("A1", "FALSE");
    });

    test("GRID-TOOLS-09 print preview draws the print area in the chosen orientation", async ({
        page,
    }) => {
        const grid = await openGrid(page, {}, "orders");
        await (await ribbon(page, "Page Layout", "Landscape")).click();
        await grid.selectRange("A1", "C5");
        await (await ribbon(page, "Page Layout", "Set print area")).click();
        await (await ribbon(page, "Page Layout", "Print preview")).click();
        const preview = page.getByRole("dialog", { name: "Print preview" });
        const firstPage = preview.getByRole("img", { name: "Page 1" });
        await expect(firstPage).toBeVisible();
        const box = await firstPage.boundingBox();
        expect(box?.width ?? 0).toBeGreaterThan(box?.height ?? 0);
        await expect(preview).toContainText("Region");
        await expect(preview).toContainText("Units");
        await expect(preview).not.toContainText("Revenue");
    });
});
