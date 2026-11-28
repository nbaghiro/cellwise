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

// Ids from .docs/e2e-surfaces.md, FMT-EXPLORE. Step 0 of the sample is the reference's "Watch the
// discount start": the slider drives the quantity in B2 from 80 to 120, the unit price is $1.20 and
// D2 holds =IF(B2>=100, B2*C2*0.9, B2*C2). The right answer is option 2.

const option = (page: Page, index: number) =>
    item(page, FMT.explore.option, ATTR.option, String(index));

async function nudge(page: Page, times: number): Promise<void> {
    const slider = tid(page, FMT.explore.slider);
    await slider.focus();
    for (let i = 0; i < times; i++) await slider.press("ArrowRight");
}

surface("FMT-EXPLORE", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("explore"));
        await expect(tid(page, FMT.explore.root)).toBeVisible();
    });

    test("FMT-EXPLORE-01 the sample shows the slider, sheet, bars, question and options", async ({
        page,
    }) => {
        await expect(page.getByRole("slider", { name: "Quantity" })).toBeVisible();
        await expect(tid(page, FMT.explore.value)).toHaveText("80");
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
        await grid.expectValue("B2", "80");
        await grid.expectValue("D2", "$96.00");
        await expect(tid(page, FMT.explore.bars)).toContainText("Quantity and total");
        await expect(tid(page, FMT.explore.bars)).toContainText("96");
        await expect(tid(page, FMT.explore.question)).toHaveText(
            "What happens to the total when the quantity goes from 99 to 100?",
        );
        await expect(page.locator(selector(FMT.explore.option))).toHaveCount(4);
        await expect(option(page, 1)).toContainText("It drops, because the discount starts");
    });

    test("FMT-EXPLORE-02 the slider moves the input cell, the watched values and the bars", async ({
        page,
    }) => {
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
        await nudge(page, 1);
        await expect(tid(page, FMT.explore.value)).toHaveText("81");
        await grid.expectValue("B2", "81");
        await grid.expectValue("D2", "$97.20");
        await expect(tid(page, FMT.explore.bars)).toContainText("97.2");

        const slider = tid(page, FMT.explore.slider);
        const box = await slider.boundingBox();
        if (!box) throw new Error("The slider isn't visible");
        await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
        await expect(tid(page, FMT.explore.value)).toHaveText(/^1[12]\d$/);
        const quantity = Number(await tid(page, FMT.explore.value).innerText());
        await grid.expectValue("B2", String(quantity));
        const total = (quantity * 1.2 * 0.9).toFixed(2);
        await grid.expectValue("D2", `$${total}`);
    });

    test("FMT-EXPLORE-07 a click on the slider gives it the arrow keys", async ({ page }) => {
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
        const slider = tid(page, FMT.explore.slider);
        const box = await slider.boundingBox();
        if (!box) throw new Error("The slider isn't visible");
        // Safari doesn't focus a range input on click, so the app has to.
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(tid(page, FMT.explore.value)).not.toHaveText("80");
        const start = Number(await tid(page, FMT.explore.value).innerText());
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowRight");
        const quantity = start + 2;
        await expect(tid(page, FMT.explore.value)).toHaveText(String(quantity));
        await grid.expectValue("B2", String(quantity));
        const total = quantity * 1.2 * (quantity >= 100 ? 0.9 : 1);
        await grid.expectValue("D2", `$${total.toFixed(2)}`);
        await expect(tid(page, FMT.explore.bars)).toContainText(String(Number(total.toFixed(2))));
    });

    test("FMT-EXPLORE-03 Check before three moves asks you to move the slider", async ({
        page,
    }) => {
        await nudge(page, 2);
        await option(page, 1).click();
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "Move the slider through its range first.",
        );
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "bad");
    });

    test("FMT-EXPLORE-04 Check with no option picked asks for an answer", async ({ page }) => {
        await nudge(page, 3);
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveText("Pick an answer first.");
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "bad");
    });

    test("FMT-EXPLORE-05 a wrong option says look again, counts a miss and allows a retry", async ({
        page,
    }) => {
        await nudge(page, 3);
        await option(page, 0).click();
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText("Look again.");
        await expect(feedback).toContainText(
            "Move the slider one step at a time around 100 and watch D2.",
        );
        await expect(option(page, 0)).toHaveAttribute(ATTR.state, "wrong");
        await expect(option(page, 1)).toBeEnabled();
        await option(page, 1).click();
        await tid(page, PLAYER.primary).click();
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
    });

    test("FMT-EXPLORE-06 the right option passes and locks the options", async ({ page }) => {
        await nudge(page, 3);
        await option(page, 1).click();
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toContainText("Right.");
        await expect(feedback).toContainText("99 units cost $118.80. 100 units cost $108.00");
        for (let i = 0; i < 4; i++) await expect(option(page, i)).toBeDisabled();
        await expect(option(page, 1)).toHaveAttribute(ATTR.state, "right");
    });
});
