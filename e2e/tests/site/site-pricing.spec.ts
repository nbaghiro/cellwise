import type { Page } from "@playwright/test";
import { ATTR, SITE } from "../../src/contract/testids";
import {
    APP_ORIGIN,
    APP_ROUTES,
    expect,
    expectAppLink,
    homeCounts,
    item,
    linkUrl,
    openHome,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-PRICING. Plans from site/kit.js KIT.plans.

const plan = (page: Page, id: "free" | "pro" | "teams") =>
    item(tid(page, SITE.pricing), SITE.plan, ATTR.plan, id);

const border = (page: Page, id: "free" | "pro" | "teams") =>
    plan(page, id).evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth));

surface("SITE-PRICING", () => {
    test.use(STILL);

    test("SITE-PRICING-01 three plans with Pro highlighted", async ({ page }) => {
        await openHome(page);
        const pricing = tid(page, SITE.pricing);
        await expect(pricing.getByRole("heading", { level: 2 })).toHaveText(
            "Start free, upgrade when you want more",
        );
        await expect(tid(pricing, SITE.plan)).toHaveCount(3);
        await expect(plan(page, "free").getByRole("heading", { level: 3 })).toHaveText("Free");
        await expect(plan(page, "free")).toContainText("$0");
        await expect(plan(page, "pro").getByRole("heading", { level: 3 })).toHaveText("Pro");
        await expect(plan(page, "pro")).toContainText("$9");
        await expect(plan(page, "pro")).toContainText("a month, billed yearly");
        await expect(plan(page, "teams").getByRole("heading", { level: 3 })).toHaveText("Teams");
        await expect(plan(page, "teams")).toContainText("$12");
        await expect(plan(page, "teams")).toContainText("a person a month");
        expect(await border(page, "pro")).toBeGreaterThan(await border(page, "free"));
        expect(await border(page, "pro")).toBeGreaterThan(await border(page, "teams"));
    });

    test("SITE-PRICING-02 plan features count units and courses from content", async ({ page }) => {
        await openHome(page);
        const { units } = await homeCounts(page);
        const courses = await tid(
            item(page, SITE.footerColumn, ATTR.value, "courses"),
            SITE.footerLink,
        ).count();
        expect(courses).toBeGreaterThan(0);
        await expect(plan(page, "pro")).toContainText(
            `All ${String(units)} units and ${String(courses)} courses`,
        );
    });

    test("SITE-PRICING-03 each plan's button goes where it says", async ({ page, request }) => {
        await openHome(page);
        const free = tid(plan(page, "free"), SITE.planCta);
        await expect(free).toHaveText("Start for free");
        await expectAppLink(free, APP_ROUTES.signUp);

        const pro = tid(plan(page, "pro"), SITE.planCta);
        await expect(pro).toHaveText("Try Pro free for 14 days");
        const trial = await linkUrl(pro);
        expect(trial.origin).toBe(APP_ORIGIN);
        expect(trial.pathname).toBe(APP_ROUTES.signUp);
        expect(trial.searchParams.get("return")).toBe("/billing?start=trial");

        const teams = tid(plan(page, "teams"), SITE.planCta);
        await expect(teams).toHaveText("Set up a class");
        const contact = await linkUrl(teams);
        expect(contact.protocol).toMatch(/^https?:$/);
        expect(contact.origin).not.toBe(APP_ORIGIN);
        expect((await request.get(contact.href)).status()).toBe(200);
    });
});
