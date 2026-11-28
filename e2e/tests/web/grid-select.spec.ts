import type { Page } from "@playwright/test";
import { ATTR, GRID } from "../../src/contract/testids";
import { APP_ROUTES, expect, isPhone, item, SheetGrid, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-SELECT, on the grid harness. `orders` has numbers in C2:D10.
// Selected cells and highlighted headers carry aria-selected="true".

async function openGrid(page: Page, fixture = "orders"): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid(fixture));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const colHeader = (grid: SheetGrid, letter: string) =>
    item(grid.root, GRID.colHeader, ATTR.value, letter);
const rowHeader = (grid: SheetGrid, row: number) =>
    item(grid.root, GRID.rowHeader, ATTR.value, String(row));
const num = (text: string) => Number(text.replace(/[$,%]/g, ""));

async function expectSelected(grid: SheetGrid, inside: string[], outside: string[]) {
    for (const addr of inside)
        await expect(grid.cell(addr)).toHaveAttribute("aria-selected", "true");
    for (const addr of outside)
        await expect(grid.cell(addr)).not.toHaveAttribute("aria-selected", "true");
}

surface("GRID-SELECT", () => {
    test("GRID-SELECT-01 clicking a cell moves the cursor and highlights its headers", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("B2");
        await grid.expectSelection("B2");
        const cursor = await grid.root.getByTestId(GRID.cursor).boundingBox();
        const cell = await grid.cell("B2").boundingBox();
        expect(Math.abs((cursor?.x ?? 0) - (cell?.x ?? 99))).toBeLessThanOrEqual(2);
        expect(Math.abs((cursor?.y ?? 0) - (cell?.y ?? 99))).toBeLessThanOrEqual(2);
        await expect(colHeader(grid, "B")).toHaveAttribute("aria-selected", "true");
        await expect(rowHeader(grid, 2)).toHaveAttribute("aria-selected", "true");
        await expect(colHeader(grid, "C")).not.toHaveAttribute("aria-selected", "true");
    });

    test("GRID-SELECT-02 shift-click selects the range between", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.selectRange("B2", "D5");
        await grid.expectSelection("B2:D5");
        await expectSelected(grid, ["B2", "C3", "D5"], ["A1", "E6", "B6"]);
    });

    test("GRID-SELECT-03 dragging selects the same range", async ({ page, isMobile }) => {
        test.skip(isMobile, "Dragging with a mouse is a desktop journey");
        const grid = await openGrid(page);
        await grid.dragRange("B2", "D5");
        await grid.expectSelection("B2:D5");
        await expectSelected(grid, ["B2", "C4", "D5"], ["A1", "E5"]);
    });

    test("GRID-SELECT-04 a column header selects the whole column", async ({ page }) => {
        const grid = await openGrid(page);
        await colHeader(grid, "C").click();
        await expect(grid.nameBox).toHaveText(/^C1(:C\d+)?$/);
        await expectSelected(grid, ["C1", "C5", "C30"], ["B5", "D5"]);
    });

    test("GRID-SELECT-05 a row header selects the whole row", async ({ page }) => {
        const grid = await openGrid(page);
        await rowHeader(grid, 3).click();
        await expect(grid.nameBox).toHaveText(/^A3(:[A-Z]+3)?$/);
        await expectSelected(grid, ["A3", "E3", "Z3"], ["A2", "A4"]);
    });

    test("GRID-SELECT-06 the status bar shows average, count and sum for several numbers", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        const values = await Promise.all(["C2", "C3", "C4"].map((a) => grid.value(a)));
        const sum = values.map(num).reduce((a, b) => a + b, 0);
        await grid.selectRange("C2", "C4");
        const status = grid.aggregates;
        const plain = async () =>
            (await status.innerText()).replace(/[,:]/g, "").replace(/\s+/g, " ");
        await expect.poll(plain).toContain(`Average ${String(+(sum / 3).toFixed(6))}`);
        await expect.poll(plain).toContain("Count 3");
        await expect.poll(plain).toContain(`Sum ${String(sum)}`);
        await grid.select("C2");
        await expect(status).toBeEmpty();
    });

    test("GRID-SELECT-07 at phone width a tap and the range control select a range", async ({
        page,
    }) => {
        test.skip(!isPhone(page), "Phone journeys run at phone width");
        const grid = await openGrid(page);
        await grid.cell("B2").tap();
        await grid.expectSelection("B2");
        await grid.root.getByRole("button", { name: "Select a range" }).tap();
        await grid.cell("D5").tap();
        await grid.expectSelection("B2:D5");
        await expectSelected(grid, ["C3"], ["E6"]);
    });
});
