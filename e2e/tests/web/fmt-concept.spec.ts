import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-CONCEPT. The sample plays the reference's concept cards:
// relative and absolute references, then order of operations, then XLOOKUP.

surface("FMT-CONCEPT", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("concept"));
        await expect(tid(page, FMT.concept.root)).toBeVisible();
    });

    test("FMT-CONCEPT-01 the card shows its kicker, title, idea and a live example", async ({
        page,
    }) => {
        await expect(tid(page, PLAYER.stepLabel)).toHaveText("New idea");
        await expect(tid(page, PLAYER.stepTitle)).toHaveText("Relative and absolute references");
        await expect(tid(page, PLAYER.task)).toContainText(
            "Cycle through the four forms on the right",
        );
        await expect(tid(page, FMT.concept.root)).toContainText(
            "A reference without dollar signs moves when you copy the formula.",
        );
        const example = tid(page, FMT.concept.example);
        await expect(example).toBeVisible();
        await expect(example).toContainText("G1");
    });

    test("FMT-CONCEPT-02 the footer says to try the example, and the button is Continue", async ({
        page,
    }) => {
        await expect(tid(page, PLAYER.feedback)).toHaveText(
            "Try the example on the right, then continue.",
        );
        await expect(tid(page, PLAYER.primary)).toHaveText("Continue");
        await expect(tid(page, PLAYER.primary)).toBeEnabled();
        await expect(tid(page, PLAYER.hint)).toBeHidden();
    });

    test("FMT-CONCEPT-03 Continue moves on without counting a miss or a hint", async ({ page }) => {
        await tid(page, PLAYER.primary).click();
        await expect(item(page, PLAYER.progressStep, ATTR.step, "0")).toHaveAttribute(
            ATTR.state,
            "done",
        );
        await expect(item(page, PLAYER.progressStep, ATTR.step, "1")).toHaveAttribute(
            ATTR.state,
            "now",
        );
        await expect(tid(page, PLAYER.stepTitle)).toHaveText("Order of operations");
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.hint)).toBeHidden();
    });
});
