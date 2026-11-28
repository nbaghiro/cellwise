import type { Page } from "@playwright/test";
import { ATTR, FMT, GRID, PLAYER, RIBBON } from "../../src/contract/testids";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-FORMAT (desktop). Step 0 of the sample is the reference's
// "Match the report" over A1:E5: bold headers with a bottom border, prices and revenue as
// currency, share as a percentage and a bold total row, so 19 cells differ at the start. Step 1
// highlights revenue over $15,000 in D2:D4 (D2 $46,200, D3 $18,000, D4 $10,240).

async function open(page: Page, step = 0): Promise<SheetGrid> {
    const path = APP_ROUTES.harnessFormat("format");
    await page.goto(step ? `${path}?step=${String(step)}` : path);
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
    const yours = new SheetGrid(tid(page, FMT.format.yours));
    await yours.ready();
    return yours;
}

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

const ribbonTab = (page: Page, name: string) => item(page, RIBBON.tab, ATTR.value, name);
const ribbonAction = (page: Page, action: string) => item(page, RIBBON.action, ATTR.value, action);
const background = (grid: SheetGrid, addr: string) =>
    grid.cell(addr).evaluate((node) => getComputedStyle(node).backgroundColor);

surface("FMT-FORMAT", () => {
    test.skip(({ isMobile }) => isMobile, "Formatting needs a desktop");

    test("FMT-FORMAT-01 the target sits beside your sheet with the ribbon and the differ count", async ({
        page,
    }) => {
        await open(page);
        const target = tid(page, FMT.format.target);
        await expect(target.getByTestId(GRID.root)).toBeVisible();
        await expect(target.getByTestId(GRID.formulaBar)).toHaveCount(0);
        await expect(new SheetGrid(target).cell("C2")).toHaveText("$1,100.00");
        await expect(tid(page, FMT.format.yours).getByTestId(GRID.formulaBar)).toBeVisible();
        await expect(ribbonTab(page, "Home")).toBeVisible();
        await expect(ribbonTab(page, "Format")).toBeVisible();
        await expect(tid(page, FMT.format.root)).toContainText("Matches");
        await expect(tid(page, FMT.format.root)).toContainText("Different");
        await expect(page.getByRole("checkbox", { name: "Show differences" })).not.toBeChecked();
        await expect(tid(page, FMT.format.diff)).toContainText("19 cells still differ.");
    });

    test("FMT-FORMAT-02 the currency shortcut formats the selection and the count drops", async ({
        page,
    }) => {
        const yours = await open(page);
        await yours.selectRange("C2", "D5");
        await yours.press("currency", await osOf(page));
        await yours.expectValue("C2", "$1,100.00");
        await yours.expectValue("D4", "$10,240.00");
        await expect(tid(page, FMT.format.diff)).toContainText("12 cells still differ.");
    });

    test("FMT-FORMAT-03 the ribbon's bold counts the same as the shortcut", async ({ page }) => {
        const yours = await open(page);
        await page.getByRole("checkbox", { name: "Show differences" }).check();
        await expect(tid(page, FMT.format.diff)).toContainText("A1 needs bold");
        await yours.selectRange("A1", "E1");
        await ribbonTab(page, "Home").click();
        await ribbonAction(page, "bold").click();
        const weight = await yours.cell("A1").evaluate((node) => getComputedStyle(node).fontWeight);
        expect(Number(weight)).toBeGreaterThanOrEqual(600);
        await expect(tid(page, FMT.format.diff)).not.toContainText("A1 needs bold");
        await expect(tid(page, FMT.format.diff)).toContainText("A1 needs bottom border");
    });

    test("FMT-FORMAT-04 Show differences marks the cells and lists up to five", async ({
        page,
    }) => {
        const yours = await open(page);
        await page.getByRole("checkbox", { name: "Show differences" }).check();
        await yours.expectMark("A1", "wrong");
        await yours.expectMark("C2", "wrong");
        await yours.expectMark("A2", "ok");
        const items = tid(page, FMT.format.diff).getByRole("listitem");
        await expect(items).toHaveCount(6);
        await expect(items.first()).toContainText("A1 needs bold");
        await expect(items.last()).toHaveText("and 21 more");
    });

    test("FMT-FORMAT-05 Check names the first difference and turns the toggle on", async ({
        page,
    }) => {
        const yours = await open(page);
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText("A1 needs bold.");
        await expect(feedback).toContainText("19 cells differ. They're marked in red.");
        await expect(page.getByRole("checkbox", { name: "Show differences" })).toBeChecked();
        await yours.expectMark("A1", "wrong");
    });

    test("FMT-FORMAT-06 a highlight rule follows its threshold", async ({ page }) => {
        const yours = await open(page, 1);
        await expect(tid(page, FMT.format.diff)).toContainText("2 cells still differ.");
        const plain = await background(yours, "D4");
        await yours.selectRange("D2", "D4");
        await ribbonTab(page, "Format").click();
        await expect(tid(page, RIBBON.threshold)).toHaveValue("15000");
        await ribbonAction(page, "cf").click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "D2 and D3 are highlighted by a rule.",
        );
        expect(await background(yours, "D2")).not.toBe(plain);
        expect(await background(yours, "D3")).toBe(await background(yours, "D2"));
        expect(await background(yours, "D4")).toBe(plain);

        await yours.selectRange("D2", "D4");
        await tid(page, RIBBON.threshold).fill("10000");
        await ribbonAction(page, "cf").click();
        await expect.poll(() => background(yours, "D4")).not.toBe(plain);
        // The target still highlights over $15,000, so D4 now differs from it.
        await expect(tid(page, FMT.format.diff)).toContainText("1 cell still differs.");
        await page.getByRole("checkbox", { name: "Show differences" }).check();
        await yours.expectMark("D4", "wrong");
    });

    test("FMT-FORMAT-09 below 1250px the target sits above your sheet", async ({ page }) => {
        await page.setViewportSize({ width: 1100, height: 900 });
        const yours = await open(page);
        const target = new SheetGrid(tid(page, FMT.format.target));
        await target.ready();
        await expect(target.viewport).toBeVisible();
        await expect(yours.viewport).toBeVisible();
        const above = await target.viewport.boundingBox();
        const below = await yours.viewport.boundingBox();
        if (!above || !below) throw new Error("Both sheets should be on screen");
        expect(above.y + above.height).toBeLessThanOrEqual(below.y);
        const panes = await Promise.all(
            [FMT.format.target, FMT.format.yours].map((id) => tid(page, id).boundingBox()),
        );
        expect(Math.abs((panes[0]?.width ?? 0) - (panes[1]?.width ?? -10))).toBeLessThanOrEqual(2);
        await expect(target.cell("E5")).toBeVisible();
        await expect(yours.cell("E5")).toBeVisible();
        const scrolls = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(scrolls).toBe(false);
    });

    test("FMT-FORMAT-07 matching every cell passes live", async ({ page }) => {
        const yours = await open(page);
        const os = await osOf(page);
        await yours.selectRange("A1", "E1");
        await yours.press("bold", os);
        await ribbonTab(page, "Home").click();
        await ribbonAction(page, "bb").click();
        await yours.selectRange("C2", "D5");
        await yours.press("currency", os);
        await yours.selectRange("E2", "E5");
        await yours.press("percent", os);
        await yours.selectRange("A5", "B5");
        await yours.press("bold", os);
        await yours.selectRange("D5", "E5");
        await yours.press("bold", os);
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText(/matches the target/i);
        await expect(tid(page, FMT.format.diff)).toContainText("Every cell matches.");
    });

    test("FMT-FORMAT-08 the ribbon shows the current selection", async ({ page }) => {
        const yours = await open(page);
        await yours.select("B3");
        await expect(tid(page, RIBBON.selection)).toHaveText("B3");
        await yours.selectRange("C2", "D5");
        await expect(tid(page, RIBBON.selection)).toHaveText("C2:D5");
        await yours.focus();
        await page.keyboard.press("Shift+ArrowDown");
        await expect(tid(page, RIBBON.selection)).toHaveText("C2:D6");
    });
});
