import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    item,
    selector,
    SheetGrid,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-CHART. Step 0 of the sample is the reference's "Pick the
// chart" (Line is right). Step 1 builds it from twelve months in A1:C13 (Month, Revenue, Orders),
// starting on a column chart; A1:B13 and A2:B13 as a line chart pass.

async function open(page: Page, step = 0): Promise<void> {
    const path = APP_ROUTES.harnessFormat("chart");
    await page.goto(step ? `${path}?step=${String(step)}` : path);
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
}

async function build(page: Page): Promise<SheetGrid> {
    await open(page, 1);
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.ready();
    return grid;
}

const pick = (page: Page, type: string) => item(page, FMT.chart.pick, ATTR.value, type);
const chartType = (page: Page, type: string) => item(page, FMT.chart.typeButton, ATTR.value, type);

surface("FMT-CHART", () => {
    test("FMT-CHART-01 the pick sample shows the question, the data and five charts", async ({
        page,
    }) => {
        await open(page);
        await expect(tid(page, FMT.chart.root)).toContainText(
            "How did monthly revenue change from January to December?",
        );
        await expect(tid(page, FMT.chart.root)).toContainText("Month");
        await expect(tid(page, FMT.chart.root)).toContainText("$18,000");
        await expect(page.locator(selector(FMT.chart.pick))).toHaveCount(5);
        for (const type of ["column", "line", "pie", "scatter", "bar"])
            await expect(pick(page, type)).toBeVisible();
        await expect(tid(page, PLAYER.feedback)).toHaveText(
            "Pick a chart with the mouse or keys 1 to 5.",
        );
    });

    test("FMT-CHART-02 key 2 picks Line, a wrong pick gets its own message", async ({ page }) => {
        await open(page);
        await page.keyboard.press("3");
        await expect(pick(page, "pie")).toHaveAttribute(ATTR.state, "on");
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("A pie shows parts of one total.");

        await page.keyboard.press("2");
        await expect(pick(page, "line")).toHaveAttribute(ATTR.state, "on");
        await expect(pick(page, "pie")).not.toHaveAttribute(ATTR.state, "on");
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "Twelve points in order over time read best as one continuous line.",
        );
    });

    test.describe("building a chart", () => {
        test.skip(({ isMobile }) => isMobile, "Building a chart needs a desktop");

        test("FMT-CHART-03 the preview follows the selection", async ({ page }) => {
            const grid = await build(page);
            await grid.selectRange("A1", "B13");
            await expect(tid(page, FMT.chart.range)).toHaveText("selection A1:B13");
            await expect(tid(page, FMT.chart.preview).locator("svg rect")).toHaveCount(12);
            await expect(tid(page, FMT.chart.preview)).toContainText("Jan");
        });

        test("FMT-CHART-04 Alt+F1 inserts the chart and an accepted one passes", async ({
            page,
        }) => {
            const grid = await build(page);
            await chartType(page, "line").click();
            await grid.selectRange("A1", "B13");
            await page.keyboard.press("Alt+F1");
            await expect(tid(page, FMT.chart.range)).toHaveText("A1:B13");
            await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
            await expect(tid(page, PLAYER.feedback)).toContainText("Line chart of A1:B13.");
        });

        test("FMT-CHART-05 a chart without the labels is named and undone", async ({ page }) => {
            const grid = await build(page);
            await chartType(page, "line").click();
            await grid.selectRange("B1", "B13");
            await tid(page, PLAYER.primary).click();
            await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
            await expect(tid(page, PLAYER.feedback)).toContainText(
                "The chart reads B1:B13, with no month labels.",
            );
            await expect(tid(page, FMT.chart.range)).toHaveText("selection B1:B13");
        });

        test("FMT-CHART-06 the wrong chart type is named with the step's reason", async ({
            page,
        }) => {
            const grid = await build(page);
            await chartType(page, "pie").click();
            await grid.selectRange("A1", "B13");
            await tid(page, PLAYER.primary).click();
            await expect(tid(page, PLAYER.feedback)).toContainText("A pie chart.");
            await expect(tid(page, PLAYER.feedback)).toContainText(
                "You picked a line chart in the last step. Switch the chart type to Line.",
            );
        });

        test("FMT-CHART-07 Escape after inserting goes back to following the selection", async ({
            page,
        }) => {
            const grid = await build(page);
            await grid.selectRange("A1", "B13");
            await page.keyboard.press("Alt+F1");
            await expect(tid(page, FMT.chart.range)).toHaveText("A1:B13");
            await grid.select("A3");
            await expect(tid(page, FMT.chart.range)).toHaveText("A1:B13");
            await page.keyboard.press("Escape");
            await expect(tid(page, FMT.chart.range)).toHaveText("selection A3");
            await grid.selectRange("A1", "C5");
            await expect(tid(page, FMT.chart.range)).toHaveText("selection A1:C5");
        });
    });
});
