import type { Page } from "@playwright/test";
import { ATTR, FMT, HARNESS } from "../../src/contract/testids";
import type { Os, ShortcutId } from "../../src/support";
import {
    APP_ROUTES,
    chord,
    expect,
    label,
    pending,
    selector,
    SheetGrid,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-KEYS, on the grid harness. `orders` has headers in A1:E1 and
// nine rows below: text in A and B, numbers in C and D, and =C2*D2 down to =C10*D10 in E. In
// `locked`, C4 is locked and holds 100, and B2:D6 around it are unlocked.

async function openGrid(page: Page, fixture = "orders"): Promise<SheetGrid> {
    await page.goto(APP_ROUTES.harnessGrid(fixture));
    const grid = new SheetGrid(page);
    await grid.ready();
    return grid;
}

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

const row = (addr: string) => Number(/\d+$/.exec(addr)?.[0] ?? "0");
const events = (page: Page) => tid(page, HARNESS.events);
const copy = (page: Page, os: Os) => page.keyboard.press(os === "mac" ? "Meta+C" : "Control+C");
const cut = (page: Page, os: Os) => page.keyboard.press(os === "mac" ? "Meta+X" : "Control+X");
const paste = (page: Page, os: Os) => page.keyboard.press(os === "mac" ? "Meta+V" : "Control+V");
const redo = (page: Page, os: Os) =>
    page.keyboard.press(os === "mac" ? "Meta+Shift+KeyZ" : "Control+KeyY");

// Drill shortcut ids and the grid command each one asks for.
const DRILL_KEYS: Record<string, ShortcutId> = {
    fill: "fillDown",
    sum: "autoSum",
    cur: "currency",
    edit: "edit",
    filter: "toggleFilter",
    jump: "jumpDown",
    bold: "bold",
    pct: "percent",
};

surface("GRID-KEYS", () => {
    test("GRID-KEYS-01 arrow keys move one cell and stop at the edges", async ({ page }) => {
        const grid = await openGrid(page, "blank");
        await grid.select("A1");
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowUp");
        await grid.expectSelection("A1");
        await page.keyboard.press("ArrowDown");
        await grid.expectSelection("A2");
        await page.keyboard.press("ArrowRight");
        await grid.expectSelection("B2");
    });

    test("GRID-KEYS-02 jumpDown goes to the last filled cell, then the next block or the edge", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        await grid.enter("A15", "later");
        await grid.select("A1");
        await grid.press("jumpDown", os);
        await grid.expectSelection("A10");
        await grid.press("jumpDown", os);
        await grid.expectSelection("A15");
        await grid.press("jumpDown", os);
        const edge = await grid.nameBox.innerText();
        expect(row(edge)).toBeGreaterThan(15);
        await grid.press("jumpDown", os);
        await grid.expectSelection(edge);
    });

    test("GRID-KEYS-03 selectToEdgeDown selects to the last filled row", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("E2");
        await grid.press("selectToEdgeDown", await osOf(page));
        await grid.expectSelection("E2:E10");
    });

    test("GRID-KEYS-04 Home goes to the start of the row, then home to A1", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("C5");
        await grid.press("rowStart", await osOf(page));
        await grid.expectSelection("A5");
        await grid.press("home", await osOf(page));
        await grid.expectSelection("A1");
    });

    test("GRID-KEYS-05 end goes to the last used cell", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("B3");
        await grid.press("end", await osOf(page));
        await grid.expectSelection("E10");
    });

    test("GRID-KEYS-06 PageDown, PageUp and Alt+PageDown move by a screen", async ({ page }) => {
        const grid = await openGrid(page, "blank");
        const os = await osOf(page);
        await grid.select("A1");
        await grid.press("pageDown", os);
        const down = await grid.nameBox.innerText();
        expect(row(down)).toBeGreaterThan(5);
        await grid.press("pageUp", os);
        await grid.expectSelection("A1");
        await grid.press("pageRight", os);
        await expect(grid.nameBox).toHaveText(/^[C-Z][A-Z]*1$/);
    });

    test("GRID-KEYS-07 Shift+Space selects the row, Control+Space the column", async ({ page }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        await grid.select("C3");
        await grid.press("selectRow", os);
        await expect(grid.nameBox).toHaveText(/^A3:[A-Z]+3$/);
        await grid.select("C3");
        await grid.press("selectColumn", os);
        await expect(grid.nameBox).toHaveText(/^C1:C\d+$/);
    });

    test("GRID-KEYS-08 selectRegion inside a table selects the current region", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("C4");
        await grid.press("selectRegion", await osOf(page));
        await grid.expectSelection("A1:E10");
    });

    test("GRID-KEYS-09 bold, currency, percent and number apply to the selection", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        await grid.selectRange("D2", "D3");
        await grid.press("currency", os);
        await grid.expectValue("D3", /^\$[\d,]+\.\d{2}$/);
        await grid.press("percent", os);
        await grid.expectValue("D3", /%$/);
        await grid.press("number", os);
        await grid.expectValue("D3", /^[\d,]+\.\d{2}$/);
        await grid.press("dateFormat", os);
        await grid.expectValue("D3", /^\d{1,2} [A-Z][a-z]{2} \d{4}$/);
        await grid.press("bold", os);
        const weight = await grid.cell("D2").evaluate((n) => getComputedStyle(n).fontWeight);
        expect(Number(weight)).toBeGreaterThanOrEqual(600);
        await grid.expectValue("D4", /^[\d.]+$/);
    });

    test("GRID-KEYS-10 today writes today's date as a date", async ({ page }) => {
        const grid = await openGrid(page, "blank");
        await grid.select("A1");
        await grid.press("today", await osOf(page));
        await grid.expectValue("A1", "20 Nov 2026");
        await expect(grid.editor).toBeHidden();
    });

    test("GRID-KEYS-11 autoSum under a column opens the editor with the range above", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        await grid.select("C11");
        await grid.press("autoSum", await osOf(page));
        await expect(grid.editor).toHaveValue("=SUM(C2:C10)");
        await grid.commit();
        await grid.expectRaw("C11", "=SUM(C2:C10)");
    });

    test("GRID-KEYS-12 undo steps back through an edit, a fill and a clear, up to 50", async ({
        page,
    }) => {
        const grid = await openGrid(page, "blank");
        const os = await osOf(page);
        await grid.enter("A1", "1");
        await grid.enter("A2", "=A1+1");
        await grid.selectRange("A2", "A4");
        await grid.press("fillDown", os);
        await grid.expectValue("A4", "4");
        await grid.select("A1");
        await page.keyboard.press("Delete");
        await grid.expectValue("A2", "1");

        await grid.press("undo", os);
        await grid.expectValue("A1", "1");
        await grid.press("undo", os);
        await grid.expectValue("A4", "");
        await grid.press("undo", os);
        await grid.expectValue("A2", "");

        await grid.select("C1");
        for (let i = 1; i <= 52; i++) {
            await page.keyboard.type(String(i));
            await page.keyboard.press("Enter");
        }
        await grid.expectValue("C52", "52");
        for (let i = 0; i < 52; i++) await grid.press("undo", os);
        await grid.expectValue("C3", "");
        await grid.expectValue("C2", "2");
        await grid.expectValue("C1", "1");
    });

    test("GRID-KEYS-13 revealActive brings the active cell back into view", async ({ page }) => {
        const grid = await openGrid(page);
        await grid.select("B3");
        // Mobile WebKit has no mouse.wheel, so scroll the first ancestor that moves.
        await grid.body.evaluate((body) => {
            for (let node: Element | null = body; node; node = node.parentElement) {
                const before = node.scrollTop + node.scrollLeft;
                node.scrollBy(1200, 1600);
                if (node.scrollTop + node.scrollLeft !== before) return;
            }
            window.scrollBy(1200, 1600);
        });
        await expect(grid.cell("B3")).not.toBeInViewport();
        await grid.press("revealActive", await osOf(page));
        await expect(grid.cell("B3")).toBeInViewport();
        await grid.expectSelection("B3");
    });

    test("GRID-KEYS-14 every command logs its name and the keys pressed", async ({ page }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        await grid.selectRange("E2", "E4");
        const commands: [ShortcutId, string][] = [
            ["fillDown", "fillDown"],
            ["bold", "bold"],
            ["undo", "undo"],
            ["selectRegion", "selectRegion"],
            ["jumpDown", "jump"],
        ];
        for (const [id, name] of commands) {
            await grid.press(id, os);
            await expect(events(page)).toContainText(name);
            await expect(events(page)).toContainText(label(id, os));
        }
    });

    test("GRID-KEYS-15 copy and paste shift relative references and keep absolute ones", async ({
        page,
    }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        await grid.select("E5");
        await page.keyboard.press("Delete");
        await grid.select("E2");
        await copy(page, os);
        await grid.select("E5");
        await paste(page, os);
        await grid.expectRaw("E5", "=C5*D5");

        await grid.enter("G2", "=$C$2*D2");
        await grid.select("G2");
        await copy(page, os);
        await grid.select("G6");
        await paste(page, os);
        await grid.expectRaw("G6", "=$C$2*D6");
        await grid.cancel();
        await expect(events(page)).toContainText("paste");
    });

    test("GRID-KEYS-16 cut and paste moves values and repoints formulas", async ({ page }) => {
        const grid = await openGrid(page);
        const os = await osOf(page);
        const reps = await Promise.all(["B2", "B3", "B4"].map((a) => grid.value(a)));
        await grid.enter("H1", "=COUNTA(B2:B4)");
        await grid.selectRange("B2", "B4");
        await cut(page, os);
        await grid.select("F2");
        await paste(page, os);
        for (const [i, rep] of reps.entries()) {
            await grid.expectValue(`F${String(i + 2)}`, rep);
            await grid.expectValue(`B${String(i + 2)}`, "");
        }
        await grid.expectRaw("H1", "=COUNTA(F2:F4)");
        await grid.expectValue("H1", "3");
    });

    test("GRID-KEYS-17 plain text from the clipboard fills a block of cells", async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== "chromium", "Clipboard permissions are granted in Chromium only");
        await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
        const grid = await openGrid(page, "blank");
        await page.evaluate(() => navigator.clipboard.writeText("Item\tQty\nPens\t40\nTape\t15"));
        await grid.select("B2");
        await paste(page, await osOf(page));
        await grid.expectValue("B2", "Item");
        await grid.expectValue("C2", "Qty");
        await grid.expectValue("B4", "Tape");
        await grid.expectValue("C4", "15");
        const align = await grid.cell("C3").evaluate((n) => getComputedStyle(n).textAlign);
        expect(align).toBe("right");
        await grid.enter("D1", "=C3+C4");
        await grid.expectValue("D1", "55");
    });

    test("GRID-KEYS-18 redo brings back an undone change until a new edit", async ({ page }) => {
        const grid = await openGrid(page, "blank");
        const os = await osOf(page);
        await grid.enter("A1", "1");
        await grid.enter("A1", "2");
        await grid.press("undo", os);
        await grid.expectValue("A1", "1");
        await redo(page, os);
        await grid.expectValue("A1", "2");
        await grid.press("undo", os);
        await grid.expectValue("A1", "1");
        await grid.enter("B1", "x");
        await redo(page, os);
        await grid.expectValue("A1", "1");
        await grid.expectValue("B1", "x");
    });

    test("GRID-KEYS-19 paste skips locked cells and reports them", async ({ page }) => {
        const grid = await openGrid(page, "locked");
        const os = await osOf(page);
        await grid.enter("B2", "7");
        await grid.select("B2");
        await copy(page, os);
        await grid.selectRange("B4", "D4");
        await paste(page, os);
        await grid.expectValue("B4", "7");
        await grid.expectValue("D4", "7");
        await grid.expectValue("C4", "100");
        await expect(events(page)).toContainText("locked");
    });

    test("GRID-KEYS-20 every drill key is one the grid handles", async ({ page }) => {
        pending("FMT-DRILL");
        await page.goto(APP_ROUTES.harnessFormat("drill"));
        await expect(page.locator(selector(FMT.drill.queueItem)).first()).toBeVisible();
        const ids = await page
            .locator(selector(FMT.drill.queueItem))
            .evaluateAll(
                (nodes, attr) => nodes.map((n) => n.getAttribute(attr) ?? ""),
                ATTR.shortcut,
            );
        expect(ids.length).toBeGreaterThan(0);
        for (const id of ids) expect(Object.keys(DRILL_KEYS), `drill key ${id}`).toContain(id);

        const grid = await openGrid(page);
        const os = await osOf(page);
        for (const id of ids) {
            const shortcut = DRILL_KEYS[id];
            if (!shortcut) continue;
            await grid.select("C3");
            await page.keyboard.press(chord(shortcut, os));
            await expect(events(page)).toContainText(label(shortcut, os));
            if (await grid.editor.isVisible()) await grid.cancel();
        }
    });
});
