import type { Page } from "@playwright/test";
import { HARNESS } from "../../src/contract/testids";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-FILL, on the grid harness. `orders` has numbers in C2:D10 and
// =C2*D2 down to =C10*D10 in E. In `locked`, C4 is locked and holds 100.

async function openGrid(page: Page, fixture = "orders"): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid(fixture));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

const num = (text: string) => Number(text.replace(/[$,%]/g, ""));

async function product(grid: SheetGrid, row: number): Promise<number> {
    return num(await grid.value(`C${String(row)}`)) * num(await grid.value(`D${String(row)}`));
}

surface("GRID-FILL", () => {
    test("GRID-FILL-01 fillDown copies the formula with shifted references", async ({ page }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        await grid.selectRange("E3", "E10");
        await page.keyboard.press("Delete");
        await grid.expectValue("E5", "");
        await grid.enter("E2", "=C2*D2");
        await grid.selectRange("E2", "E10");
        await grid.press("fillDown", os);
        await grid.expectRaw("E3", "=C3*D3");
        await grid.expectRaw("E10", "=C10*D10");
        expect(num(await grid.value("E5"))).toBeCloseTo(await product(grid, 5), 6);
        await expect(tid(page, HARNESS.events)).toContainText("fillDown");
    });

    test("GRID-FILL-02 an absolute reference stays fixed when filled", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("G1", "0.1");
        await grid.enter("F2", "=E2*$G$1");
        await grid.selectRange("F2", "F10");
        await grid.press("fillDown", await osOf(page));
        await grid.expectRaw("F10", "=E10*$G$1");
        await grid.expectRaw("F6", "=E6*$G$1");
    });

    test("GRID-FILL-03 fillRight shifts the columns", async ({ page }) => {
        const grid = await openGrid(page, "blank");
        for (const [addr, n] of [
            ["A1", "1"],
            ["B1", "2"],
            ["C1", "3"],
            ["D1", "4"],
        ] as const)
            await grid.enter(addr, n);
        await grid.enter("A2", "=A1*2");
        await grid.selectRange("A2", "D2");
        await grid.press("fillRight", await osOf(page));
        await grid.expectRaw("B2", "=B1*2");
        await grid.expectRaw("D2", "=D1*2");
        await grid.expectValue("D2", "8");
    });

    test("GRID-FILL-04 fillSelection writes the shifted formula into every selected cell", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.selectRange("F2", "F10");
        await grid.type("=C2+D2");
        await grid.press("fillSelection", await osOf(page));
        await grid.expectRaw("F2", "=C2+D2");
        await grid.expectRaw("F7", "=C7+D7");
        await grid.expectRaw("F10", "=C10+D10");
    });

    test("GRID-FILL-05 filling across a locked cell skips it", async ({ page }) => {
        const grid = await openGrid(page, "locked");
        await grid.enter("B4", "5");
        await grid.selectRange("B4", "D4");
        await grid.press("fillRight", await osOf(page));
        await grid.expectValue("C4", "100");
        await grid.expectValue("D4", "5");
    });

    test("GRID-FILL-06 filling copies the number format", async ({ page }) => {
        const grid = await openGrid(page, "blank");
        const os = await osOf(page);
        await grid.enter("A1", "5");
        await grid.select("A1");
        await grid.press("currency", os);
        await grid.expectValue("A1", "$5.00");
        await grid.enter("A2", "7");
        await grid.selectRange("A1", "A3");
        await grid.press("fillDown", os);
        await grid.expectValue("A2", "$5.00");
        await grid.expectValue("A3", "$5.00");
    });
});
