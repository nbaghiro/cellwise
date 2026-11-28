import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, isPhone, item, selector, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-CHOICE. Step 0 of the sample is the reference's "Pick the
// chart": four cards in four columns (Line, Pie, Scatter, Column), and Line is right.

const card = (page: Page, index: number) => item(page, FMT.choice.card, ATTR.option, String(index));

surface("FMT-CHOICE", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("choice"));
        await expect(tid(page, FMT.choice.root)).toBeVisible();
    });

    test("FMT-CHOICE-01 the question and cards form a radiogroup in the step's columns", async ({
        page,
    }) => {
        await expect(tid(page, FMT.choice.question)).toHaveText(
            "You want to show monthly revenue from January to June. Which chart reads best?",
        );
        const group = page.getByRole("radiogroup");
        await expect(group.getByRole("radio")).toHaveCount(4);
        await expect(card(page, 0)).toContainText("Line");
        await expect(card(page, 3)).toContainText("Column");
        if (!isPhone(page)) {
            const xs = await page
                .locator(selector(FMT.choice.card))
                .evaluateAll((nodes) => nodes.map((n) => Math.round(n.getBoundingClientRect().x)));
            expect(new Set(xs).size).toBe(4);
        }
    });

    test("FMT-CHOICE-02 a number key picks that card", async ({ page }) => {
        await page.keyboard.press("3");
        await expect(card(page, 2)).toHaveAttribute("aria-checked", "true");
        await expect(card(page, 0)).toHaveAttribute("aria-checked", "false");
    });

    test("FMT-CHOICE-03 a wrong card says why on the card and counts a miss", async ({ page }) => {
        await card(page, 1).click();
        await tid(page, PLAYER.primary).click();
        const why =
            "Six slices of similar size are hard to compare, and a pie hides the order of months.";
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("Not that one.");
        await expect(tid(page, PLAYER.feedback)).toContainText(why);
        await expect(card(page, 1).getByTestId(FMT.choice.why)).toHaveText(why);
        await expect(card(page, 1)).toHaveAttribute(ATTR.state, "wrong");
        await expect(card(page, 0)).toBeEnabled();
    });

    test("FMT-CHOICE-04 the right card passes, shows every why and locks the cards", async ({
        page,
    }) => {
        await card(page, 0).click();
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText("Right.");
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "Use a line when the horizontal axis is time and the trend is the point.",
        );
        for (let i = 0; i < 4; i++) {
            await expect(card(page, i)).toBeDisabled();
            await expect(card(page, i).getByTestId(FMT.choice.why)).not.toBeEmpty();
        }
        await expect(card(page, 0)).toHaveAttribute(ATTR.state, "right");
    });
});
