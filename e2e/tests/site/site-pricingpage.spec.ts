import type { Page } from "@playwright/test";
import { ATTR, SITE } from "../../src/contract/testids";
import {
    APP_ORIGIN,
    expect,
    item,
    linkUrl,
    SITE_ROUTES,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-PRICINGPAGE. Plans and copy from simple/more.js initPricing.

const plan = (page: Page, id: "free" | "pro" | "teams") => item(page, SITE.plan, ATTR.plan, id);
const interval = (page: Page, value: "monthly" | "yearly") =>
    item(page, SITE.interval, ATTR.value, value);

async function openPricing(page: Page): Promise<void> {
    await page.goto(SITE_ROUTES.pricing);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pricing");
}

surface("SITE-PRICINGPAGE", () => {
    test.use(STILL);

    test("SITE-PRICINGPAGE-01 the pricing page opens on yearly with three plans", async ({
        page,
    }) => {
        await openPricing(page);
        await expect(page.locator("main")).toContainText(
            "Every plan opens every exercise it includes from the start. There are no paths to unlock.",
        );
        await expect(interval(page, "monthly")).toHaveText("Monthly");
        await expect(interval(page, "yearly")).toHaveText("Yearly");
        await expect(interval(page, "yearly")).toHaveAttribute(ATTR.state, "on");
        await expect(interval(page, "monthly")).toHaveAttribute(ATTR.state, "off");
        await expect(tid(page, SITE.plan)).toHaveCount(3);
        await expect(plan(page, "free")).toContainText("$0");
        await expect(plan(page, "pro")).toContainText("$9");
        await expect(plan(page, "pro")).toContainText("per month, billed yearly");
        await expect(plan(page, "teams")).toContainText("$12");
    });

    test("SITE-PRICINGPAGE-02 Monthly shows the monthly prices; Yearly restores them", async ({
        page,
    }) => {
        await openPricing(page);
        await interval(page, "monthly").click();
        await expect(interval(page, "monthly")).toHaveAttribute(ATTR.state, "on");
        await expect(plan(page, "pro")).toContainText("$12");
        await expect(plan(page, "pro")).toContainText("per month");
        await expect(plan(page, "pro")).not.toContainText("billed yearly");
        await expect(plan(page, "teams")).toContainText("$15");
        await interval(page, "yearly").click();
        await expect(interval(page, "yearly")).toHaveAttribute(ATTR.state, "on");
        await expect(plan(page, "pro")).toContainText("$9");
        await expect(plan(page, "teams")).toContainText("$12");
        await expect(plan(page, "teams")).not.toContainText("$15");
    });

    test("SITE-PRICINGPAGE-03 the badges question says badges stay and Pro goes read-only", async ({
        page,
    }) => {
        await openPricing(page);
        const question = page.locator("details", {
            has: page.getByText("What happens to my badges if I stop paying?", { exact: true }),
        });
        await question.locator("summary").click();
        await expect(question).toHaveAttribute("open");
        await expect(question).toContainText("You keep every badge you've earned.");
        await expect(question).toContainText("read-only");
    });

    test("SITE-PRICINGPAGE-04 the Pro button carries the monthly price when Monthly is on", async ({
        page,
    }) => {
        await openPricing(page);
        const pro = tid(plan(page, "pro"), SITE.planCta);
        await expect(pro).toHaveText("Try Pro free for 14 days");
        const yearly = await linkUrl(pro);
        expect(yearly.origin).toBe(APP_ORIGIN);
        expect(yearly.href).toMatch(/yearly/);
        await interval(page, "monthly").click();
        await expect.poll(async () => (await linkUrl(pro)).href).toMatch(/monthly/);
        expect((await linkUrl(pro)).origin).toBe(APP_ORIGIN);
    });
});
