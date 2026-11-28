import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-FIX. The sample is the reference's order sheet with four
// reported problems: C4's VLOOKUP lacks FALSE, E4 reads H2 instead of $H$1, D6 has #REF! and F5
// holds 12 stored as text.

const FIXES = [
    ["C4", "=VLOOKUP(A4,$G$4:$H$8,2,FALSE)"],
    ["E4", "=D4*$H$1"],
    ["D6", "=B6*C6"],
    ["F5", "12"],
] as const;

const issue = (page: Page, index: number) => item(page, FMT.fix.issue, ATTR.step, String(index));

surface("FMT-FIX", () => {
    let grid: SheetGrid;

    test.beforeEach(async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("fix"));
        grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
    });

    test("FMT-FIX-01 the sample lists the reported problems beside the sheet", async ({ page }) => {
        await expect(tid(page, PLAYER.stepLabel)).toHaveText("Fix the sheet");
        await expect(tid(page, FMT.fix.issues)).toContainText("Reported problems");
        await expect(tid(page, FMT.fix.count)).toHaveText("0 of 4 fixed");
        await expect(issue(page, 0)).toContainText(
            "The stapler (SKU 103) is priced at $1.20, but the price list says $8.00.",
        );
        for (let i = 0; i < 4; i++)
            await expect(issue(page, i)).toHaveAttribute(ATTR.state, "todo");
        await grid.expectValue("C4", "$1.20");
        await grid.expectValue("D6", "#REF!");
    });

    test("FMT-FIX-02 fixing one problem ticks it off with the reason", async ({ page }) => {
        await grid.enter("C4", FIXES[0][1]);
        await expect(issue(page, 0)).toHaveAttribute(ATTR.state, "done");
        await expect(issue(page, 0)).toContainText(
            "Without FALSE, VLOOKUP uses approximate match on an unsorted list and picks the wrong row.",
        );
        await expect(tid(page, FMT.fix.count)).toHaveText("1 of 4 fixed");
        await grid.expectValue("C4", "$8.00");
        await grid.expectMark("C4", "ok");
        await expect(issue(page, 1)).toHaveAttribute(ATTR.state, "todo");
    });

    test("FMT-FIX-03 Check with problems left names how many and the first one", async ({
        page,
    }) => {
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText("4 still open.");
        await expect(feedback).toContainText("The stapler (SKU 103) is priced at $1.20");

        await grid.enter("C4", FIXES[0][1]);
        await tid(page, PLAYER.primary).click();
        await expect(feedback).toContainText("3 still open.");
        await expect(feedback).toContainText("One tax amount shows $0.00.");
    });

    test("FMT-FIX-04 hint 1 outlines the cells with problems", async ({ page }) => {
        await tid(page, PLAYER.hint).click();
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "The cells with problems are outlined.",
        );
        for (const [addr] of FIXES) await grid.expectMark(addr, "suspect");
        await grid.expectMark("C3", null);
    });

    test("FMT-FIX-05 hints 2 and 3 name a cell, then give its answer", async ({ page }) => {
        const hint = tid(page, PLAYER.hint);
        const feedback = tid(page, PLAYER.feedback);
        await hint.click();
        await hint.click();
        await expect(feedback).toContainText("Start with C4.");
        await expect(feedback).toContainText(
            "Compare C4's formula with C3's. One argument is missing.",
        );
        await hint.click();
        await expect(feedback).toContainText("C4:");
        await expect(feedback).toContainText("Add FALSE as the fourth argument");
        await expect(feedback).toContainText("=VLOOKUP(A4,$G$4:$H$8,2,FALSE)");
    });

    test("FMT-FIX-06 fixing every problem passes live", async ({ page }) => {
        for (const [addr, text] of FIXES) await grid.enter(addr, text);
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toContainText("All 4 problems fixed.");
        await expect(tid(page, FMT.fix.count)).toHaveText("4 of 4 fixed");
        await grid.expectValue("F8", "$36.00");
        for (const [addr] of FIXES) await grid.expectMark(addr, "ok");
    });
});
