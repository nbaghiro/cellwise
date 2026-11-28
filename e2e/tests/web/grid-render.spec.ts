import type { Page } from "@playwright/test";
import { ATTR, GRID, HARNESS } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-RENDER, on the grid harness. Fixtures: `orders` has the
// headers Region, Rep, Units, Price and Revenue in A1:E1 and nine rows below; `formats` holds
// 1240 as currency in B2, 0.62 as a percentage in B3, 1234567 as an integer in B4 and the date
// 20 Nov 2026 in B5; `locked` has its headers in row 1 locked.

async function openGrid(page: Page, fixture = "blank"): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid(fixture));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const style = (grid: SheetGrid, addr: string, prop: "color" | "fontWeight" | "textAlign") =>
    grid.cell(addr).evaluate((node, p) => getComputedStyle(node)[p], prop);

/** Right edge of a cell's text as drawn, clipped by any ancestor that hides overflow. */
const visibleRight = (grid: SheetGrid, addr: string) =>
    grid.cell(addr).evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        let right = range.getBoundingClientRect().right;
        for (let el: Element | null = node; el; el = el.parentElement) {
            if (getComputedStyle(el).overflowX !== "visible")
                right = Math.min(right, el.getBoundingClientRect().right);
            if (el.getAttribute("data-testid") === "grid") break;
        }
        return right;
    });

const rightEdge = async (grid: SheetGrid, addr: string) => {
    const box = await grid.cell(addr).boundingBox();
    if (!box) throw new Error(`${addr} isn't visible`);
    return box.x + box.width;
};

surface("GRID-RENDER", () => {
    test("GRID-RENDER-01 headers, header cells and right-aligned numbers", async ({ page }) => {
        const grid = await openGrid(page, "orders");
        await expect(item(grid.root, GRID.colHeader, ATTR.value, "A")).toHaveText("A");
        await expect(item(grid.root, GRID.colHeader, ATTR.value, "E")).toHaveText("E");
        await expect(item(grid.root, GRID.rowHeader, ATTR.value, "1")).toHaveText("1");
        await expect(item(grid.root, GRID.rowHeader, ATTR.value, "10")).toHaveText("10");
        await grid.expectValue("A1", "Region");
        expect(Number(await style(grid, "A1", "fontWeight"))).toBeGreaterThan(
            Number(await style(grid, "A2", "fontWeight")),
        );
        expect(await style(grid, "C2", "textAlign")).toBe("right");
        expect(await style(grid, "A2", "textAlign")).not.toBe("right");
    });

    test("GRID-RENDER-02 number formats show currency, percent, integer and date", async ({
        page,
    }) => {
        const grid = await openGrid(page, "formats");
        await grid.expectValue("B2", "$1,240.00");
        await grid.expectValue("B3", "62%");
        await grid.expectValue("B4", "1,234,567");
        await grid.expectValue("B5", "20 Nov 2026");
        await grid.expectRaw("B2", "1240");
    });

    test("GRID-RENDER-03 every error value shows in the error style", async ({ page }) => {
        const grid = await openGrid(page);
        const cases: [string, string, string][] = [
            ["A1", "=1/0", "#DIV/0!"],
            ["A2", "=NA()", "#N/A"],
            ["A3", "=INDEX(H1:H2,5)", "#REF!"],
            ["A4", "=NOSUCHFUNCTION(1)", "#NAME?"],
            ["A5", '="a"+1', "#VALUE!"],
            ["A6", "=SQRT(-1)", "#NUM!"],
            ["A7", "=SUM(H1:H2 J1:J2)", "#NULL!"],
            ["A8", "=FILTER(H1:H2,H1:H2>5)", "#CALC!"],
            ["A9", "=SEQUENCE(2)", "#SPILL!"],
        ];
        await grid.enter("A10", "blocks the spill");
        await grid.enter("C1", "5");
        for (const [addr, formula] of cases) await grid.enter(addr, formula);
        const plain = await style(grid, "C1", "color");
        for (const [addr, , error] of cases) {
            await grid.expectValue(addr, error);
            expect(await style(grid, addr, "color"), `${addr} colour`).not.toBe(plain);
        }
    });

    test("GRID-RENDER-04 typing into a locked cell changes nothing and reports it", async ({
        page,
    }) => {
        const grid = await openGrid(page, "locked");
        const before = await grid.value("A1");
        await grid.select("A1");
        await grid.type("x");
        await expect(grid.editor).toBeHidden();
        await grid.expectValue("A1", before);
        await expect(tid(page, HARNESS.events)).toContainText("locked");
        await expect(tid(page, HARNESS.events)).toContainText("A1");
    });

    test("GRID-RENDER-05 a number stored as text aligns left", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("A1", "'123");
        await grid.enter("A2", "123");
        await grid.expectValue("A1", "123");
        await grid.expectRaw("A1", "'123");
        expect(await style(grid, "A1", "textAlign")).not.toBe("right");
        expect(await style(grid, "A2", "textAlign")).toBe("right");
    });

    test("GRID-RENDER-06 long text spills into an empty neighbour and clips at a full one", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("A1", "Quarterly revenue by region and product line");
        await grid.select("D4");
        expect(await visibleRight(grid, "A1")).toBeGreaterThan((await rightEdge(grid, "A1")) + 10);
        await grid.enter("B1", "x");
        await expect
            .poll(async () => (await visibleRight(grid, "A1")) - (await rightEdge(grid, "A1")))
            .toBeLessThanOrEqual(1);
    });

    test("GRID-RENDER-07 a circular reference warns, names the cells and shows 0", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.enter("A1", "=A1+1");
        const warning = grid.root.getByRole("alert");
        await expect(warning).toContainText(/circular reference/i);
        await expect(warning).toContainText("A1");
        await grid.expectValue("A1", "0");

        await grid.select("A1");
        await page.keyboard.press("Delete");
        await grid.enter("B1", "=C1");
        await grid.enter("C1", "=B1+1");
        await expect(warning).toContainText("B1");
        await expect(warning).toContainText("C1");
        await grid.expectValue("B1", "0");
        await grid.expectValue("C1", "0");
    });

    test("GRID-RENDER-08 manual calculation keeps old values until F9", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.enter("A1", "2");
        await grid.enter("B1", "=A1*10");
        await grid.expectValue("B1", "20");
        await grid.root.getByRole("button", { name: "Calculation options" }).click();
        await page.getByRole("menuitemradio", { name: "Manual" }).click();
        await grid.enter("A1", "3");
        await grid.expectValue("B1", "20");
        await expect(tid(grid.root, GRID.status)).toContainText("Calculate");
        await grid.focus();
        await page.keyboard.press("F9");
        await grid.expectValue("B1", "30");
        await expect(tid(grid.root, GRID.status)).not.toContainText("Calculate");
    });

    test("GRID-RENDER-09 seeded RAND values repeat and change only on an edit or F9", async ({
        page,
        seedRandom,
    }) => {
        await seedRandom(7);
        let grid = await openGrid(page);
        const play = async () => {
            await grid.enter("A1", "=RAND()");
            await grid.enter("A2", "=RANDBETWEEN(1,6)");
            return [await grid.value("A1"), await grid.value("A2")];
        };
        const first = await play();
        expect(Number(first[0])).toBeGreaterThanOrEqual(0);
        expect(Number(first[0])).toBeLessThan(1);
        expect(Number(first[1])).toBeGreaterThanOrEqual(1);
        expect(Number(first[1])).toBeLessThanOrEqual(6);
        await grid.select("D5");
        await grid.expectValue("A1", first[0] ?? "");

        await page.reload();
        grid = new SheetGrid(page);
        await grid.ready();
        expect(await play()).toEqual(first);

        await grid.focus();
        await page.keyboard.press("F9");
        await expect(grid.cell("A1")).not.toHaveText(first[0] ?? "");
    });
});
