import { ATTR, SITE } from "../../src/contract/testids";
import {
    expect,
    expectClearOfNav,
    isPhone,
    item,
    openHome,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-FAQ. Questions from site/kit.js KIT.faq.

const QUESTIONS = [
    "Do I have to follow a course?",
    "How is my answer checked?",
    "Does it work on Windows and Mac?",
    "What happens to my badges if I stop paying?",
];

surface("SITE-FAQ", () => {
    test.use(STILL);

    test("SITE-FAQ-01 four questions, closed", async ({ page }) => {
        await openHome(page);
        const items = tid(tid(page, SITE.faq), SITE.faqItem);
        await expect(items).toHaveCount(QUESTIONS.length);
        for (const [i, question] of QUESTIONS.entries()) {
            const entry = items.nth(i);
            await expect(entry).toHaveJSProperty("tagName", "DETAILS");
            await expect(entry).not.toHaveAttribute("open");
            await expect(entry.locator("summary")).toHaveText(question);
        }
    });

    test("SITE-FAQ-02 a question opens on click or Enter and its plus turns", async ({ page }) => {
        await openHome(page);
        const items = tid(tid(page, SITE.faq), SITE.faqItem);
        const first = items.nth(0);
        const plus = first.locator("summary svg");
        const turn = () => plus.evaluate((el) => getComputedStyle(el).transform);
        const closed = await turn();
        await first.locator("summary").click();
        await expect(first).toHaveAttribute("open");
        await expect(first.locator("p")).toBeVisible();
        await expect.poll(turn).not.toBe(closed);

        const second = items.nth(1);
        await second.locator("summary").focus();
        await page.keyboard.press("Enter");
        await expect(second).toHaveAttribute("open");
        await expect(second).toContainText("Your formula is run again with different inputs.");
    });

    test("SITE-FAQ-03 the footer Questions link scrolls to the questions", async ({ page }) => {
        await openHome(page);
        const learn = item(page, SITE.footerColumn, ATTR.value, "learn");
        const link = learn.getByRole("link", { name: "Questions" });
        await link.click();
        await expect(page).toHaveURL(/#faq$/);
        if (isPhone(page)) await expect(tid(page, SITE.nav)).toBeInViewport();
        await expectClearOfNav(page, tid(page, SITE.faq));
    });
});
