import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, SheetGrid, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-ASSEMBLE. Step 0 of the sample is the reference's "Count the
// big orders": =COUNTIF(C2:C8, ">1000") in E2 returns 3, with SUMIF(, A2:A8 and "North" as
// distractors.

const TOKENS = ["COUNTIF(", "C2:C8", ", ", '">1000"', ")"];
const EXTRA = ["SUMIF(", "A2:A8", '"North"'];

const bank = (page: Page) => tid(page, FMT.assemble.bank);
const slots = (page: Page) => tid(page, FMT.assemble.slots);
const bankToken = (page: Page, text: string) =>
    item(bank(page), FMT.assemble.token, ATTR.value, text);
const placedToken = (page: Page, text: string) =>
    item(slots(page), FMT.assemble.placed, ATTR.value, text);

async function place(page: Page, tokens: readonly string[]): Promise<void> {
    for (const token of tokens) await bankToken(page, token).click();
}

async function bankOrder(page: Page): Promise<string[]> {
    return bank(page)
        .getByTestId(FMT.assemble.token)
        .evaluateAll(
            (nodes, attr) => nodes.map((node) => node.getAttribute(attr) ?? ""),
            ATTR.value,
        );
}

surface("FMT-ASSEMBLE", () => {
    test.beforeEach(async ({ page, seedRandom }) => {
        await seedRandom(7);
        await page.goto(APP_ROUTES.harnessFormat("assemble"));
        await expect(tid(page, FMT.assemble.root)).toBeVisible();
    });

    test("FMT-ASSEMBLE-01 the sample shows the target, empty slots and a seeded token bank", async ({
        page,
    }) => {
        await expect(tid(page, FMT.assemble.root)).toContainText("E2");
        await expect(slots(page)).toHaveText("=");
        await expect(tid(page, FMT.assemble.preview)).toHaveText(
            "The result appears here as you build.",
        );
        const order = await bankOrder(page);
        expect([...order].sort()).toEqual([...TOKENS, ...EXTRA].sort());

        await page.reload();
        await expect(bank(page)).toBeVisible();
        expect(await bankOrder(page)).toEqual(order);
    });

    test("FMT-ASSEMBLE-02 clicked tokens move to the slots and the preview runs them", async ({
        page,
    }) => {
        await place(page, TOKENS);
        for (const token of TOKENS) {
            await expect(placedToken(page, token)).toBeVisible();
            await expect(bankToken(page, token)).toBeDisabled();
        }
        await expect(bankToken(page, "SUMIF(")).toBeEnabled();
        const preview = tid(page, FMT.assemble.preview);
        await expect(preview).toContainText('=COUNTIF(C2:C8, ">1000")');
        await expect(preview).toContainText(/3\s*$/);
    });

    test("FMT-ASSEMBLE-03 clicking a placed token returns it to the bank", async ({ page }) => {
        await place(page, ["COUNTIF(", "C2:C8"]);
        await placedToken(page, "C2:C8").click();
        await expect(placedToken(page, "C2:C8")).toHaveCount(0);
        await expect(bankToken(page, "C2:C8")).toBeEnabled();
        await expect(placedToken(page, "COUNTIF(")).toBeVisible();
    });

    test("FMT-ASSEMBLE-04 Backspace in the slots removes the last token", async ({ page }) => {
        await place(page, ["COUNTIF(", "C2:C8"]);
        await slots(page).focus();
        await page.keyboard.press("Backspace");
        await expect(placedToken(page, "C2:C8")).toHaveCount(0);
        await expect(placedToken(page, "COUNTIF(")).toBeVisible();
        await expect(slots(page)).toHaveText("=COUNTIF(");
    });

    test("FMT-ASSEMBLE-05 Check with nothing placed says the formula is empty", async ({
        page,
    }) => {
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("The formula is empty.");
    });

    test("FMT-ASSEMBLE-06 a formula that errors names the error and the order to use", async ({
        page,
    }) => {
        await place(page, [")", "COUNTIF(", "C2:C8"]);
        await tid(page, PLAYER.primary).click();
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toContainText("That formula returns #NAME?.");
        await expect(feedback).toContainText(
            "Check the order: function name, open bracket, arguments separated by commas, close bracket.",
        );
    });

    test("FMT-ASSEMBLE-07 a wrong formula says what it returns and what was wanted", async ({
        page,
    }) => {
        await place(page, ["SUMIF(", "C2:C8", ", ", '">1000"', ")"]);
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("It returns 3735, not 3.");
    });

    test("FMT-ASSEMBLE-08 the right order passes on Enter and writes the target cell", async ({
        page,
    }) => {
        await place(page, TOKENS);
        await slots(page).focus();
        await page.keyboard.press("Enter");
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toContainText("Ana, Dee and Fay each sold more than $1,000.");
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.expectValue("E2", "3");
        await grid.expectMark("E2", "ok");
        await grid.expectRaw("E2", '=COUNTIF(C2:C8, ">1000")');
    });

    test("FMT-ASSEMBLE-09 hint 2 names the first token out of place", async ({ page }) => {
        await place(page, ["SUMIF(", "C2:C8"]);
        await tid(page, PLAYER.hint).click();
        await tid(page, PLAYER.hint).click();
        await expect(tid(page, PLAYER.feedback)).toContainText("Token 1 is out of place.");
    });
});
