import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-GUIDED. The sample is the reference's guided build: a
// subtotal in D2 (B2 is $4.50, C2 is 12), filling it down, then locking the tax rate. The steps
// share one sheet ("keep").

surface("FMT-GUIDED", () => {
    let grid: SheetGrid;

    test.beforeEach(async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("guided"));
        grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
    });

    test("FMT-GUIDED-01 the step shows its kicker, task, sheet and the pointing tip", async ({
        page,
    }) => {
        await expect(tid(page, PLAYER.stepLabel)).toHaveText("Do it");
        await expect(tid(page, PLAYER.stepTitle)).toHaveText("Subtotal for one row");
        await expect(tid(page, PLAYER.task)).toHaveText(
            "In D2, multiply the price by the quantity.",
        );
        await expect(grid.root).toBeVisible();
        await grid.expectValue("B2", "$4.50");
        await expect(tid(page, FMT.guided.pointHint)).toHaveText(
            "While typing a formula, click a cell to insert its reference. Drag to insert a range.",
        );
    });

    test("FMT-GUIDED-02 a typed formula passes as soon as it's committed", async ({ page }) => {
        await grid.enter("D2", "=B2*C2");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText("Right: $54.00.");
        await grid.expectMark("D2", "ok");
        await expect(tid(page, PLAYER.primary)).toHaveText("Continue");
    });

    test("FMT-GUIDED-03 a formula built by pointing passes the same way", async ({ page }) => {
        await grid.select("D2");
        await grid.type("=");
        await grid.cell("B2").click();
        await grid.type("*");
        await grid.cell("C2").click();
        await expect(grid.editor).toHaveValue("=B2*C2");
        await grid.commit();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText("Right: $54.00.");
        await grid.expectMark("D2", "ok");
    });

    test("FMT-GUIDED-04 a typed value doesn't pass, and the live line says why", async ({
        page,
    }) => {
        await grid.enter("D2", "54");
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toContainText("D2");
        await expect(feedback).toContainText(/typed/);
        await expect(feedback).not.toHaveAttribute(ATTR.state, "ok");
        await grid.expectMark("D2", null);
        await expect(tid(page, PLAYER.primary)).toHaveText("Check");
    });

    test("FMT-GUIDED-05 a step that keeps the sheet starts where the last one left it", async ({
        page,
    }) => {
        await grid.enter("D2", "=B2*C2");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await tid(page, PLAYER.primary).click();
        await expect(item(page, PLAYER.progressStep, ATTR.step, "1")).toHaveAttribute(
            ATTR.state,
            "now",
        );
        await expect(tid(page, PLAYER.stepTitle)).toHaveText("Fill it down");
        const next = new SheetGrid(tid(page, PLAYER.stage));
        await next.ready();
        await next.expectValue("D2", "$54.00");
        await next.expectRaw("D2", "=B2*C2");
        await next.expectValue("D3", "");
    });

    test("FMT-GUIDED-06 three hint levels get more specific, and the last gives the answer", async ({
        page,
    }) => {
        const feedback = tid(page, PLAYER.feedback);
        const hint = tid(page, PLAYER.hint);
        await hint.click();
        await expect(feedback).toContainText("Nudge.");
        await expect(feedback).toContainText("Select D2 and type an equals sign.");
        await hint.click();
        await expect(feedback).toContainText("More specific.");
        await expect(feedback).toContainText(
            "Type =B2*C2, or click the cells instead of typing their addresses.",
        );
        await hint.click();
        await expect(feedback).toContainText("The answer.");
        await expect(feedback).toContainText("=B2*C2, then Enter.");
        await expect(feedback).not.toHaveAttribute(ATTR.state, "bad");
    });
});
