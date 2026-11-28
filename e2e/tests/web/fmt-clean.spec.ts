import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import type { Os } from "../../src/support";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-CLEAN. Step 0 of the sample is the reference's "Fix the
// names" (A2:A6 hold names with stray spaces and capitals, B2:B6 should read Ada Lovelace to Edsger
// Dijkstra). Step 2 is "Make the amounts numbers", where B2 should hold the number 1200.

const NAMES = [
    "Ada Lovelace",
    "Grace Hopper",
    "Alan Turing",
    "Katherine Johnson",
    "Edsger Dijkstra",
];

async function open(page: Page, step = 0): Promise<SheetGrid> {
    const path = APP_ROUTES.harnessFormat("clean");
    await page.goto(step ? `${path}?step=${String(step)}` : path);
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

surface("FMT-CLEAN", () => {
    test("FMT-CLEAN-01 the sample shows the raw column, an empty clean column and Flash Fill", async ({
        page,
    }) => {
        const grid = await open(page);
        await grid.expectValue("A1", "Name (raw)");
        await grid.expectValue("B1", "Name");
        await expect(grid.cell("A2")).toContainText("ada LOVELACE");
        for (let row = 2; row <= 6; row++) await grid.expectValue(`B${String(row)}`, "");
        await expect(page.getByRole("heading", { name: "Flash Fill" })).toBeVisible();
        await expect(tid(page, FMT.clean.flashFillBar)).toBeHidden();
    });

    test("FMT-CLEAN-02 the first cleaned value brings Flash Fill suggestions", async ({ page }) => {
        const grid = await open(page);
        await grid.enter("B2", NAMES[0] ?? "");
        const bar = tid(page, FMT.clean.flashFillBar);
        await expect(bar).toBeVisible();
        await expect(bar).toContainText(
            "Flash Fill can fill 4 more cells in column B following your example in B2.",
        );
        await expect(tid(page, FMT.clean.accept)).toBeVisible();
        await grid.expectRaw("B3", "");
    });

    test("FMT-CLEAN-03 Ctrl+E writes the suggestions and the step passes", async ({ page }) => {
        const grid = await open(page);
        await grid.enter("B2", NAMES[0] ?? "");
        await expect(tid(page, FMT.clean.flashFillBar)).toBeVisible();
        await grid.focus();
        await page.keyboard.press("Control+KeyE");
        for (const [i, name] of NAMES.entries()) await grid.expectValue(`B${String(i + 2)}`, name);
        await expect(tid(page, FMT.clean.flashFillBar)).toBeHidden();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText("Five clean names.");
    });

    test("FMT-CLEAN-04 a PROPER and TRIM formula filled down passes too", async ({ page }) => {
        const grid = await open(page);
        await grid.enter("B2", "=PROPER(TRIM(A2))");
        await grid.selectRange("B2", "B6");
        await grid.press("fillDown", await osOf(page));
        await grid.expectRaw("B6", "=PROPER(TRIM(A6))");
        await grid.expectValue("B4", "Alan Turing");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
    });

    test("FMT-CLEAN-05 a trailing space is named in the check", async ({ page }) => {
        const grid = await open(page);
        const typed = [...NAMES];
        typed[2] = "Alan Turing ";
        for (const [i, name] of typed.entries()) await grid.enter(`B${String(i + 2)}`, name);
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText('B4 shows "Alan Turing ".');
        await expect(feedback).toContainText("There are extra spaces.");
    });

    test("FMT-CLEAN-06 a number stored as text fails in a numeric column", async ({ page }) => {
        const grid = await open(page, 2);
        await grid.enter("B2", "'1200");
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText('B2 shows "1200".');
        await expect(feedback).toContainText("It's still text, so SUM will skip it.");
    });
});
