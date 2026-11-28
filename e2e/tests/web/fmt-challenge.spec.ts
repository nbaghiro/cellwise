import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-CHALLENGE. Step 0 of the sample is the reference's "North
// region revenue" (the North rows in A2:C8 total $2,590.00, model answer =SUMIF(A2:A8,"North",C2:C8)).
// Step 1 is "Price the whole order", which fills F2:F5.

async function open(page: Page, step = 0): Promise<SheetGrid> {
    const path = APP_ROUTES.harnessFormat("challenge");
    await page.goto(step ? `${path}?step=${String(step)}` : path);
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(step))).toHaveAttribute(
        ATTR.state,
        "now",
    );
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    await grid.ready();
    return grid;
}

const check = (page: Page) => tid(page, PLAYER.primary).click();

surface("FMT-CHALLENGE", () => {
    test("FMT-CHALLENGE-01 the rules show, and only Check judges the answer", async ({ page }) => {
        const grid = await open(page);
        await expect(tid(page, FMT.challenge.rules)).toContainText("How it's checked");
        await expect(tid(page, FMT.challenge.rules)).toContainText(
            "Any formula that gets the right answer passes.",
        );
        await expect(tid(page, PLAYER.feedback)).toHaveText(
            "Any correct method passes. Press Check when you're ready.",
        );
        await expect(tid(page, PLAYER.primary)).toHaveText("Check");
        await grid.enter("E2", '=SUMIF(A2:A8,"North",C2:C8)');
        await grid.expectValue("E2", "$2,590.00");
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.primary)).toHaveText("Check");
    });

    test("FMT-CHALLENGE-02 Check with the target empty says where to start", async ({ page }) => {
        await open(page);
        await check(page);
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("E2 is empty.");
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "Start with = and build your formula.",
        );
    });

    test("FMT-CHALLENGE-03 the right number typed by hand doesn't pass", async ({ page }) => {
        const grid = await open(page);
        await grid.enter("E2", "2590");
        await check(page);
        await expect(tid(page, PLAYER.feedback)).toContainText("E2 holds a typed value.");
        await expect(tid(page, PLAYER.feedback)).toContainText("Write a formula");
    });

    test("FMT-CHALLENGE-04 a formula that's right only for today's inputs fails on changed ones", async ({
        page,
        seedRandom,
    }) => {
        await seedRandom(7);
        const grid = await open(page);
        await grid.enter("E2", "=C2+C4+C6");
        await grid.expectValue("E2", "$2,590.00");
        await check(page);
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "bad");
        await expect(feedback).toContainText("Right answer, but it doesn't follow the data.");
        await expect(feedback).toContainText(/When .+, E2 showed \$[\d,.]+ instead of \$[\d,.]+\./);
        const first = await feedback.innerText();

        await page.reload();
        const again = new SheetGrid(tid(page, PLAYER.stage));
        await again.enter("E2", "=C2+C4+C6");
        await check(page);
        await expect(feedback).toHaveText(first);
    });

    test("FMT-CHALLENGE-05 a banned pattern gets that pattern's message", async ({ page }) => {
        const grid = await open(page);
        await grid.enter("E2", "=2590");
        await check(page);
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("E2 has the answer typed in.");
    });

    test("FMT-CHALLENGE-06 a formula in only the first target asks you to fill it down", async ({
        page,
    }) => {
        const grid = await open(page, 1);
        await grid.enter("F2", "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)");
        await grid.expectValue("F2", "$2.75");
        await check(page);
        await expect(tid(page, PLAYER.feedback)).toContainText("F3 is empty.");
        await expect(tid(page, PLAYER.feedback)).toContainText("Fill your formula from F2 to F3.");
    });

    test("FMT-CHALLENGE-07 another correct method passes and lists the author's solutions", async ({
        page,
    }) => {
        const grid = await open(page);
        await grid.enter("E2", '=SUMIFS(C2:C8,A2:A8,"North")');
        await check(page);
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toContainText("Solved, and it holds up with changed inputs.");
        await grid.expectMark("E2", "ok");
        const solutions = tid(page, FMT.challenge.solutions);
        await expect(solutions).toContainText('=SUMIF(A2:A8,"North",C2:C8)');
        await expect(solutions).not.toContainText(/players|%/);
    });
});
