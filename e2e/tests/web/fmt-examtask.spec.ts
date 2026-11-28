import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER, RIBBON } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-EXAMTASK. The sample runs on the reference's orders sheet
// (A1:E9: Order, Region, Rep, Amount, Size; the amounts in D2:D9 total 7525). Its steps: 0 currency
// on D2:D9, 1 a SUM in D10, 2 a table over A1:E9, 3 a column chart of D1:D9, 4 freeze the top row.

async function open(page: Page, step = 0): Promise<SheetGrid> {
    const path = APP_ROUTES.harnessFormat("exam-task");
    await page.goto(step ? `${path}?step=${String(step)}` : path);
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.ready();
    return grid;
}

const ribbonTab = (page: Page, name: string) => item(page, RIBBON.tab, ATTR.value, name);
const ribbonAction = (page: Page, action: string) => item(page, RIBBON.action, ATTR.value, action);

async function expectPass(page: Page, message: string): Promise<void> {
    await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
    await expect(tid(page, PLAYER.feedback)).toContainText(message);
}

surface("FMT-EXAMTASK", () => {
    test("FMT-EXAMTASK-01 the task shows its objective with a target icon, the ribbon and sheet", async ({
        page,
    }) => {
        const grid = await open(page);
        await expect(tid(page, PLAYER.kicker)).toHaveText("Exam task");
        await expect(tid(page, PLAYER.stepTitle)).not.toBeEmpty();
        const objective = tid(page, FMT.examTask.objective);
        await expect(objective).toContainText("2.2 Format cells and ranges");
        await expect(objective.locator("svg")).toBeVisible();
        await expect(tid(page, PLAYER.task)).toHaveText(
            "Apply the Currency number format to cells D2:D9.",
        );
        await expect(tid(page, RIBBON.root)).toBeVisible();
        await expect(grid.root).toBeVisible();
        await grid.expectValue("D2", "420");
    });

    test("FMT-EXAMTASK-02 currency from the ribbon passes live", async ({ page }) => {
        const grid = await open(page);
        await grid.selectRange("D2", "D9");
        await ribbonTab(page, "Home").click();
        await ribbonAction(page, "cur").click();
        await grid.expectValue("D2", "$420.00");
        await expectPass(page, "D2:D9 shows Currency.");
    });

    test("FMT-EXAMTASK-03 a total without a function doesn't pass", async ({ page }) => {
        const grid = await open(page, 1);
        await grid.enter("D10", "=D2+D3+D4+D5+D6+D7+D8+D9");
        await grid.expectValue("D10", "7525");
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "ok");
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "D10 gives the right kind of answer without SUM.",
        );
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "This task asks for the SUM function.",
        );
    });

    test("FMT-EXAMTASK-04 a wrong result marks the cell with the reason", async ({ page }) => {
        const grid = await open(page, 1);
        await grid.enter("D10", "=SUM(D2:D8)");
        await tid(page, PLAYER.primary).click();
        await grid.expectMark("D10", "wrong");
        await expect(tid(page, PLAYER.feedback)).toContainText("D10 shows 5650.");
        await expect(tid(page, PLAYER.feedback)).toContainText("The total should cover D2 to D9.");
    });

    test("FMT-EXAMTASK-05 a table and a chart from the ribbon pass their checks", async ({
        page,
    }) => {
        const grid = await open(page, 2);
        await grid.selectRange("A1", "E9");
        await ribbonTab(page, "Format").click();
        await ribbonAction(page, "table").click();
        await expectPass(page, "A1:E9 is a table.");

        await tid(page, PLAYER.primary).click();
        const chartStep = new SheetGrid(tid(page, PLAYER.stage));
        await chartStep.selectRange("D1", "D9");
        await ribbonTab(page, "Insert").click();
        await ribbonAction(page, "colchart").click();
        const chart = tid(page, FMT.examTask.chart);
        await expect(chart).toContainText("Chart of D1:D9");
        await expect(chart.locator("svg rect").first()).toBeVisible();
        await expectPass(page, "Column chart of D1:D9.");
    });

    test("FMT-EXAMTASK-06 freezing panes from the ribbon passes", async ({ page }) => {
        const grid = await open(page, 4);
        // The sample sheet nearly fits its box, so a shorter box gives row 1 room to scroll away.
        await page.addStyleTag({ content: ".exam-sheet .cw-scroll { max-height: 140px; }" });
        const scrollTo = async (top: number) => {
            await grid.viewport.evaluate((node, y) => {
                node.scrollTop = y;
            }, top);
            return grid.viewport.evaluate((node) => node.scrollTop);
        };
        // Without freezing, scrolling takes row 1 out of view.
        expect(await scrollTo(400)).toBeGreaterThan(60);
        await expect(grid.cell("A1")).not.toBeInViewport();
        await scrollTo(0);

        await grid.select("A2");
        await ribbonTab(page, "View").click();
        await ribbonAction(page, "freeze").click();
        await expectPass(page, "Row 1 stays in view.");
        expect(await scrollTo(400)).toBeGreaterThan(60);
        await expect(grid.cell("A3")).not.toBeInViewport();
        await expect(grid.cell("A1")).toBeInViewport({ ratio: 1 });
        await expect(grid.cell("C1")).toBeInViewport({ ratio: 1 });
    });
});
