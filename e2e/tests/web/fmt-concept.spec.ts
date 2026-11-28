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
        await expect(tid(page, PLAYER.kicker)).toHaveText("New idea");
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
        await expect(tid(page, PLAYER.root)).toHaveAttribute(ATTR.misses, "0");
    });

    test("FMT-CONCEPT-05 the interactive examples update when used", async ({ page }) => {
        const example = tid(page, FMT.concept.example);
        await example.getByRole("button", { name: "G1", exact: true }).click();
        await expect(example.getByRole("button", { name: "$G$1" })).toBeVisible();
        await expect(example).toContainText("Locked: always G1");
        const copies = example.locator("table td");
        await expect(copies).toHaveCount(16);
        await expect(copies.filter({ hasText: /^G1$/ })).toHaveCount(16);

        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.stepTitle)).toHaveText("Order of operations");
        await expect(tid(page, FMT.concept.value)).toHaveText("10");
        await example.getByRole("button", { name: "=(A1+B1)*C1" }).click();
        await expect(example.getByRole("button", { name: "=(A1+B1)*C1" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        await expect(tid(page, FMT.concept.formula)).toHaveText("=(A1+B1)*C1");
        await expect(tid(page, FMT.concept.value)).toHaveText("14");
        await expect(tid(page, FMT.concept.note)).toHaveText(
            "The brackets add first: 4 + 3 is 7, then 7 × 2 is 14.",
        );
    });
});

// The links card from formulas/other-workbooks, one pill per thing that happens to the source.
const LINKS = [
    {
        pill: "Both open",
        formula: "='[Budget 2026.xlsx]Q1'!$B$4",
        value: "$12,400.00",
        state: "ok",
        note: "updates as that cell changes",
    },
    {
        pill: "Source closed",
        formula: "='C:\\Finance\\[Budget 2026.xlsx]Q1'!$B$4",
        value: "$12,400.00",
        state: "ok",
        note: "shows the value saved with the link",
    },
    {
        pill: "Rows added while closed",
        formula: "='C:\\Finance\\[Budget 2026.xlsx]Q1'!$B$4",
        value: "$9,850.00",
        state: "bad",
        note: "nothing warns you",
    },
    {
        pill: "Source renamed",
        formula: "='C:\\Finance\\[Budget 2026.xlsx]Q1'!$B$4",
        value: "$12,400.00",
        state: "bad",
        note: "Change Source in Data > Workbook Links",
    },
] as const;

surface("FMT-CONCEPT", () => {
    test("FMT-CONCEPT-04 each pill on the links card changes the formula, value and note", async ({
        page,
    }) => {
        await page.goto(
            `${APP_ROUTES.harnessFormat("concept")}?exercise=${encodeURIComponent("formulas/other-workbooks")}`,
        );
        await expect(tid(page, PLAYER.stepTitle)).toHaveText("Links to another workbook");
        const example = tid(page, FMT.concept.example);
        for (const link of LINKS) {
            const pill = example.getByRole("button", { name: link.pill, exact: true });
            await pill.click();
            await expect(pill).toHaveAttribute("aria-pressed", "true");
            await expect(example.locator("[aria-pressed=true]")).toHaveCount(1);
            await expect(tid(page, FMT.concept.formula)).toHaveText(link.formula);
            await expect(tid(page, FMT.concept.value)).toHaveText(link.value);
            await expect(tid(page, FMT.concept.value)).toHaveAttribute(ATTR.state, link.state);
            await expect(tid(page, FMT.concept.note)).toContainText(link.note);
        }
    });
});
