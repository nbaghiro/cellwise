import { ATTR, GRID, PLAYER, REFERENCE } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    item,
    screenHeading,
    settings,
    SheetGrid,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Page } from "@playwright/test";
import { attrs, doneWith, readPractise } from "./app-support";

// Ids from .docs/e2e-surfaces.md, APP-REFERENCE. Reference: simple/more.js initReference. SUM is
// the first function: B1:B3 hold 420, 385 and 510, and B4 holds =SUM(B1:B3).

const selected = (page: Page) =>
    tid(page, REFERENCE.item).and(page.locator('[aria-selected="true"]'));
const refGrid = (page: Page) => new SheetGrid(tid(page, REFERENCE.sheet));
const category = (page: Page, name: string) =>
    tid(page, REFERENCE.category).filter({ hasText: new RegExp(`^${name}$`) });

surface("APP-REFERENCE", () => {
    test("APP-REFERENCE-01 the reference opens on the first function with search focused", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.reference);
        await expect(screenHeading(page)).toHaveText("Reference");
        await expect(tid(page, REFERENCE.root)).toContainText(
            "Every function here runs in a small live sheet. Change the numbers to see what it does.",
        );
        await expect(tid(page, REFERENCE.search)).toBeFocused();
        await expect(tid(page, REFERENCE.category).first()).toHaveText("All");
        await expect(tid(page, REFERENCE.category).first()).toHaveAttribute(ATTR.state, "on");
        const items = tid(tid(page, REFERENCE.list), REFERENCE.item);
        expect(await items.count()).toBeGreaterThan(1);
        const first = (await items.first().getAttribute(ATTR.fn)) ?? "";
        await expect(items.first()).toHaveAttribute("aria-selected", "true");
        await expect(tid(page, REFERENCE.name)).toHaveText(first);
    });

    test("APP-REFERENCE-02 the detail has the syntax, a live sheet and Practise it", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.referenceFn("SUM"));
        const detail = tid(page, REFERENCE.detail);
        await expect(detail).toContainText("Maths");
        await expect(tid(detail, REFERENCE.name)).toHaveText("SUM");
        await expect(detail).toContainText("Adds numbers, cells and ranges.");
        await expect(tid(detail, REFERENCE.syntax)).toHaveText("=SUM(number1, [number2], ...)");
        const g = refGrid(page);
        await g.expectValue("B4", "1315");
        await g.expectRaw("B4", "=SUM(B1:B3)");
        await expect(tid(detail, REFERENCE.practise)).toContainText("Practise it");
    });

    test("APP-REFERENCE-03 changing an input recalculates the result", async ({ page }) => {
        await page.goto(APP_ROUTES.referenceFn("SUM"));
        const g = refGrid(page);
        await g.enter("B1", "500");
        await g.expectValue("B4", "1395");
    });

    test("APP-REFERENCE-04 the edit key from the help line opens the formula", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await page.goto(APP_ROUTES.referenceFn("SUM"));
        await expect(tid(page, REFERENCE.detail)).toContainText("press F2 to change the formula");
        const g = refGrid(page);
        await g.select("B4");
        await g.press("edit", "win");
        await expect(g.editor).toBeVisible();
        await expect(g.editor).toHaveText("=SUM(B1:B3)");
        await g.cancel();
        await page.evaluate(
            ([key, value]) => {
                localStorage.setItem(key, value);
            },
            [STORAGE.settings, JSON.stringify(settings("mac"))] as const,
        );
        await page.reload();
        await expect(tid(page, REFERENCE.detail)).toContainText(
            "press Ctrl+U to change the formula",
        );
        await g.select("B4");
        await g.press("edit", "mac");
        await expect(g.editor).toHaveText("=SUM(B1:B3)");
    });

    test("APP-REFERENCE-05 a category narrows the list", async ({ page }) => {
        await page.goto(APP_ROUTES.reference);
        const all = await tid(page, REFERENCE.item).count();
        await category(page, "Lookup").click();
        await expect(category(page, "Lookup")).toHaveAttribute(ATTR.state, "on");
        await expect(category(page, "All")).toHaveAttribute(ATTR.state, "off");
        const items = tid(page, REFERENCE.item);
        await expect(item(page, REFERENCE.item, ATTR.fn, "XLOOKUP")).toBeVisible();
        await expect(item(page, REFERENCE.item, ATTR.fn, "SUM")).toHaveCount(0);
        expect(await items.count()).toBeLessThan(all);
        for (const entry of await items.all()) await expect(entry).toContainText("Lookup");
    });

    test("APP-REFERENCE-06 search narrows the list and the arrows move the selection", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.reference);
        const search = tid(page, REFERENCE.search);
        await search.fill("look");
        await expect(item(page, REFERENCE.item, ATTR.fn, "XLOOKUP")).toBeVisible();
        await expect(item(page, REFERENCE.item, ATTR.fn, "SUM")).toHaveCount(0);
        const names = await attrs(page, REFERENCE.item, ATTR.fn);
        expect(names.length).toBeGreaterThan(1);
        await page.keyboard.press("ArrowDown");
        await expect(selected(page)).toHaveAttribute(ATTR.fn, names[0] ?? "");
        await expect(tid(page, REFERENCE.name)).toHaveText(names[0] ?? "");
        await page.keyboard.press("ArrowDown");
        await expect(selected(page)).toHaveAttribute(ATTR.fn, names[1] ?? "");
        await expect(tid(page, REFERENCE.name)).toHaveText(names[1] ?? "");
        await page.keyboard.press("ArrowUp");
        await expect(selected(page)).toHaveAttribute(ATTR.fn, names[0] ?? "");
        await expect(search).toBeFocused();
    });

    test("APP-REFERENCE-07 no match asks for a shorter search", async ({ page }) => {
        await page.goto(APP_ROUTES.reference);
        await tid(page, REFERENCE.search).fill("zzzz");
        await expect(tid(page, REFERENCE.empty)).toHaveText(
            'No function matches "zzzz". Try a shorter search.',
        );
        await expect(tid(page, REFERENCE.item)).toHaveCount(0);
    });

    test("APP-REFERENCE-08 a function path selects that function", async ({ page }) => {
        await page.goto(APP_ROUTES.referenceFn("XLOOKUP"));
        await expect(item(page, REFERENCE.item, ATTR.fn, "XLOOKUP")).toHaveAttribute(
            "aria-selected",
            "true",
        );
        await expect(tid(page, REFERENCE.name)).toHaveText("XLOOKUP");
    });

    test("APP-REFERENCE-09 Practise it opens a linked exercise and notes earned badges", async ({
        page,
        seedProgress,
    }) => {
        const [first] = await readPractise(page, "XLOOKUP");
        expect(first, "XLOOKUP links to an exercise").toBeTruthy();
        await seedProgress(doneWith([first ?? ""], "2026-11-12T10:00:00Z"));
        await page.goto(APP_ROUTES.referenceFn("XLOOKUP"));
        const entry = item(page, REFERENCE.practiseItem, ATTR.exercise, first ?? "");
        await expect(entry).toContainText("Badge earned");
        await entry.getByRole("button").click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(first ?? "")}$`));
        await expect(tid(page, PLAYER.root)).toBeVisible();
    });

    test("APP-REFERENCE-10 a function no exercise uses says so", async ({ page }) => {
        await page.goto(APP_ROUTES.referenceFn("MOD"));
        const practise = tid(page, REFERENCE.practise);
        await expect(tid(practise, REFERENCE.practiseItem)).toHaveCount(0);
        await expect(practise).toContainText("No exercise focuses on MOD yet.");
    });

    test("APP-REFERENCE-11 an unknown function falls back to the first one", async ({ page }) => {
        await page.goto(APP_ROUTES.referenceFn("NOTAFUNCTION"));
        const first = tid(page, REFERENCE.item).first();
        await expect(first).toHaveAttribute("aria-selected", "true");
        await expect(tid(page, REFERENCE.name)).toHaveText(
            (await first.getAttribute(ATTR.fn)) ?? "",
        );
        await expect(tid(page, GRID.root)).toBeVisible();
    });
});
