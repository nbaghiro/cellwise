import type { Page } from "@playwright/test";
import { ATTR, RIBBON } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-TABLES, on the `tables` harness fixture (headers Region, Rep,
// Units, Price and Revenue in A1:E1, nine rows below). The harness shows the small ribbon above
// the grid.

async function openTable(page: Page): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid("tables"));
    const grid = new SheetGrid(page);
    await grid.ready();
    await grid.selectRange("A1", "E10");
    await item(page, RIBBON.tab, ATTR.value, "Format").click();
    await item(page, RIBBON.action, ATTR.value, "table").click();
    return grid;
}

const num = (text: string) => Number(text.replace(/[$,]/g, ""));
const background = (grid: SheetGrid, addr: string) =>
    grid.cell(addr).evaluate((n) => getComputedStyle(n).backgroundColor);

async function columnSum(grid: SheetGrid, col: string, from: number, to: number): Promise<number> {
    let sum = 0;
    for (let r = from; r <= to; r++) sum += num(await grid.value(`${col}${String(r)}`));
    return sum;
}

surface("GRID-TABLES", () => {
    test("GRID-TABLES-01 format as table draws the header, bands and filter buttons", async ({
        page,
    }) => {
        const grid = await openTable(page);
        expect(await background(grid, "A1")).not.toBe(await background(grid, "A2"));
        expect(await background(grid, "A2")).not.toBe(await background(grid, "A3"));
        expect(await background(grid, "A2")).toBe(await background(grid, "A4"));
        expect(await background(grid, "A11")).not.toBe(await background(grid, "A2"));
        for (const head of ["Region", "Rep", "Units", "Price", "Revenue"])
            await expect(grid.root.getByRole("button", { name: `Filter ${head}` })).toBeVisible();
        await expect(
            tid(page, RIBBON.root).getByRole("textbox", { name: "Table name" }),
        ).toHaveValue("Table1");
    });

    test("GRID-TABLES-02 a calculated column fills with each row's own values", async ({
        page,
    }) => {
        const grid = await openTable(page);
        await grid.enter("F1", "Total");
        await grid.enter("F2", "=[@Units]*[@Price]");
        for (const r of [3, 6, 10]) {
            const row = String(r);
            await grid.expectRaw(`F${row}`, "=[@Units]*[@Price]");
            const want = num(await grid.value(`C${row}`)) * num(await grid.value(`D${row}`));
            expect(num(await grid.value(`F${row}`))).toBeCloseTo(want, 6);
        }
    });

    test("GRID-TABLES-03 a table column reference sums and follows a new row", async ({ page }) => {
        const grid = await openTable(page);
        const units = await columnSum(grid, "C", 2, 10);
        await grid.enter("H1", "=SUM(Table1[Units])");
        expect(num(await grid.value("H1"))).toBeCloseTo(units, 6);
        await grid.enter("A11", "North");
        await grid.enter("C11", "10");
        await expect.poll(async () => num(await grid.value("H1"))).toBeCloseTo(units + 10, 6);
    });

    test("GRID-TABLES-04 typing under the table grows it and fills calculated columns", async ({
        page,
    }) => {
        const grid = await openTable(page);
        await grid.enter("F1", "Total");
        await grid.enter("F2", "=[@Units]*[@Price]");
        const band = await background(grid, "A3");
        await grid.enter("A11", "West");
        await grid.expectRaw("F11", "=[@Units]*[@Price]");
        expect(await background(grid, "A11")).toBe(band);
        await expect(grid.root.getByRole("button", { name: "Filter Total" })).toBeVisible();
    });
});
