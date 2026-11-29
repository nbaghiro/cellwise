import type { Page } from "@playwright/test";
import { ATTR, RIBBON } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-CONDFMT, on the `rules` harness fixture: a blank exercise
// sheet with the small ribbon above it. Each journey types its own data.

async function openGrid(page: Page, cells: Record<string, string>): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid("rules"));
    const grid = new SheetGrid(page);
    await grid.ready();
    for (const [addr, text] of Object.entries(cells)) await grid.enter(addr, text);
    return grid;
}

const formatTab = (page: Page) => item(page, RIBBON.tab, ATTR.value, "Format").click();
const look = (grid: SheetGrid, addr: string) =>
    grid.cell(addr).evaluate((n) => {
        const s = getComputedStyle(n);
        return `${s.backgroundColor} ${s.backgroundImage}`;
    });

async function highlightOver(page: Page, grid: SheetGrid, from: string, to: string, v: string) {
    await grid.selectRange(from, to);
    await formatTab(page);
    await tid(page, RIBBON.threshold).fill(v);
    await item(page, RIBBON.action, ATTR.value, "cf").click();
}

surface("GRID-CONDFMT", () => {
    test("GRID-CONDFMT-01 a greater-than rule fills only the cells above the threshold", async ({
        page,
    }) => {
        const grid = await openGrid(page, { A1: "50", A2: "150", A3: "99", A4: "101", C1: "1" });
        const plain = await look(grid, "C1");
        await highlightOver(page, grid, "A1", "A4", "100");
        await grid.select("C3");
        expect(await look(grid, "A2")).not.toBe(plain);
        expect(await look(grid, "A4")).toBe(await look(grid, "A2"));
        expect(await look(grid, "A1")).toBe(plain);
        expect(await look(grid, "A3")).toBe(plain);
    });

    test("GRID-CONDFMT-02 the fill follows a value across the threshold", async ({ page }) => {
        const grid = await openGrid(page, { A1: "50", A2: "150", C1: "1" });
        const plain = await look(grid, "C1");
        await highlightOver(page, grid, "A1", "A2", "100");
        const lit = await look(grid, "A2");
        expect(lit).not.toBe(plain);
        await grid.enter("A1", "200");
        await expect.poll(() => look(grid, "A1")).toBe(lit);
        await grid.enter("A2", "20");
        await expect.poll(() => look(grid, "A2")).toBe(plain);
    });

    test("GRID-CONDFMT-03 colour scales and data bars span the range's minimum to maximum", async ({
        page,
    }) => {
        const grid = await openGrid(page, {
            A1: "10",
            A2: "50",
            A3: "90",
            B1: "10",
            B2: "50",
            B3: "90",
        });
        await grid.selectRange("A1", "A3");
        await formatTab(page);
        await tid(page, RIBBON.root).getByRole("button", { name: "Colour scale" }).click();
        const scale = await Promise.all(["A1", "A2", "A3"].map((a) => look(grid, a)));
        expect(new Set(scale).size).toBe(3);

        await grid.selectRange("B1", "B3");
        await tid(page, RIBBON.root).getByRole("button", { name: "Data bars" }).click();
        const barWidth = (addr: string) =>
            grid.cell(addr).evaluate((n) => {
                const bar = [...n.querySelectorAll("*")].find(
                    (el) => getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)",
                );
                return bar ? bar.getBoundingClientRect().width : 0;
            });
        const widths = [await barWidth("B1"), await barWidth("B2"), await barWidth("B3")];
        expect(widths[0]).toBeLessThan(widths[1] ?? 0);
        expect(widths[1]).toBeLessThan(widths[2] ?? 0);
        const cell = await grid.cell("B3").boundingBox();
        expect(widths[2]).toBeGreaterThan((cell?.width ?? 0) * 0.8);
    });

    test("GRID-CONDFMT-04 a formula rule highlights whole rows", async ({ page }) => {
        const grid = await openGrid(page, {
            A1: "SO-1",
            B1: "420",
            C1: "Late",
            A2: "SO-2",
            B2: "1280",
            C2: "On time",
            A3: "SO-3",
            B3: "315",
            C3: "Late",
            E1: "1",
        });
        const plain = await look(grid, "E1");
        await grid.selectRange("A1", "C3");
        await formatTab(page);
        await tid(page, RIBBON.root).getByRole("button", { name: "New rule" }).click();
        const dialog = page.getByRole("dialog", { name: "New rule" });
        await dialog.getByRole("radio", { name: "Use a formula" }).check();
        await dialog.getByRole("textbox", { name: "Formula" }).fill('=$C1="Late"');
        await dialog.getByRole("button", { name: "OK" }).click();
        await grid.select("E3");
        for (const addr of ["A1", "B1", "C1", "A3", "B3", "C3"])
            expect(await look(grid, addr), addr).not.toBe(plain);
        for (const addr of ["A2", "B2", "C2"]) expect(await look(grid, addr), addr).toBe(plain);
    });
});
