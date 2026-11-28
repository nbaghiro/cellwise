import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-PREDICT. Step 0 of the sample is the reference's "What
// happens to G1?" (E2 holds =D2*G1, filled down; the answer is option 2, =D4*G3). The typed-number
// step asks for 1250 and sits at ?step=2.

const TYPED_STEP = 2;

async function open(page: Page, step = 0): Promise<void> {
    const path = APP_ROUTES.harnessFormat("predict");
    await page.goto(step ? `${path}?step=${String(step)}` : path);
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
}

/** The player counts misses on its root; a wrong Check adds one, a prompt for input doesn't. */
async function expectMisses(page: Page, count: number): Promise<void> {
    await expect(tid(page, PLAYER.root)).toHaveAttribute(ATTR.misses, String(count));
}

const option = (page: Page, index: number) =>
    item(page, FMT.predict.option, ATTR.option, String(index));

surface("FMT-PREDICT", () => {
    test("FMT-PREDICT-01 the options sample shows a read-only sheet and a radiogroup", async ({
        page,
    }) => {
        await open(page);
        await expect(tid(page, PLAYER.kicker)).toHaveText("Predict");
        await expect(tid(page, FMT.predict.question)).toHaveText(
            "E2 holds =D2*G1. You fill it down to E4. What formula ends up in E4?",
        );
        const group = page.getByRole("radiogroup");
        await expect(group.getByRole("radio")).toHaveCount(4);
        await expect(option(page, 0)).toContainText("1");
        await expect(option(page, 0)).toContainText("=D4*G1");
        await expect(option(page, 1)).toContainText("=D4*G3");

        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
        await grid.cell("E3").click();
        await page.keyboard.type("5");
        await expect(grid.editor).toBeHidden();
        await grid.expectValue("E3", "");
    });

    test("FMT-PREDICT-02 Check with nothing picked asks for an answer and counts no miss", async ({
        page,
    }) => {
        await open(page);
        await expectMisses(page, 0);
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveText(
            "Pick an answer first. Number keys work too.",
        );
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.primary)).toHaveText("Check");
        await expectMisses(page, 0);
    });

    test("FMT-PREDICT-03 a number key picks that option", async ({ page }) => {
        await open(page);
        await page.keyboard.press("2");
        await expect(option(page, 1)).toHaveAttribute("aria-checked", "true");
        await expect(option(page, 0)).toHaveAttribute("aria-checked", "false");
        await expect(option(page, 2)).toHaveAttribute("aria-checked", "false");
    });

    test("FMT-PREDICT-04 the right answer passes and the reveal fills the sheet", async ({
        page,
    }) => {
        await open(page);
        await page.keyboard.press("2");
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toContainText("Right.");
        await expect(feedback).toContainText(
            "Both references move down two rows, so G1 becomes G3.",
        );
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        for (const addr of ["E3", "E4", "E5"]) await grid.expectMark(addr, "ok");
        await expect(grid.cell("E4")).toContainText("=D4*G3");
    });

    test("FMT-PREDICT-05 a wrong answer reveals the right one and counts one miss", async ({
        page,
    }) => {
        await open(page);
        await expectMisses(page, 0);
        await page.keyboard.press("1");
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText("Not quite. It's =D4*G3.");
        await expect(feedback).toContainText("G3 is empty, which is why the tax shows $0.00.");
        for (let i = 0; i < 4; i++) await expect(option(page, i)).toBeDisabled();
        await expect(option(page, 1)).toHaveAttribute(ATTR.state, "right");
        await expect(option(page, 0)).toHaveAttribute(ATTR.state, "wrong");
        await expect(tid(page, PLAYER.primary)).toHaveText("Continue");
        await expectMisses(page, 1);
    });

    test("FMT-PREDICT-06 Enter in an empty number box asks for a number", async ({ page }) => {
        await open(page, TYPED_STEP);
        const input = tid(page, FMT.predict.input);
        await input.focus();
        await page.keyboard.press("Enter");
        await expect(tid(page, PLAYER.feedback)).toHaveText("Type a number first.");
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "bad");
        await expectMisses(page, 0);
    });

    test("FMT-PREDICT-07 a typed number ignores $, commas, % and spaces", async ({ page }) => {
        await open(page, TYPED_STEP);
        const input = tid(page, FMT.predict.input);
        await input.fill(" $1,250 ");
        await input.press("Enter");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText("Right.");

        for (const typed of ["1250%", "12 50", "1250.004"]) {
            await open(page, TYPED_STEP);
            await tid(page, FMT.predict.input).fill(typed);
            await tid(page, FMT.predict.input).press("Enter");
            await expect(tid(page, PLAYER.feedback), typed).toHaveAttribute(ATTR.state, "ok");
            await expectMisses(page, 0);
        }
    });
});
