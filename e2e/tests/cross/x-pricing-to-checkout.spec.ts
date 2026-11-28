import type { Page, TestInfo } from "@playwright/test";
import { ACCOUNT, ATTR, BILLING, SHELL, SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    API_ROUTES,
    APP_ROUTES,
    confirmPayment,
    expect,
    item,
    me,
    pending,
    SITE_ROUTES,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-PRICING-TO-CHECKOUT. Needs the auth and Stripe stand-ins
// (CELLWISE_STAND_INS=1 on the API), which accept any email and the code 000000.

const app = (path: string) => new URL(path, URLS.web).href;

/** A new address per run, so the account has never trialled. */
const freshEmail = (info: TestInfo) =>
    `x-pricing-${info.project.name}-${String(info.workerIndex)}-${String(Date.now())}@example.com`;

async function signUp(page: Page, email: string): Promise<void> {
    const form = tid(page, ACCOUNT.signIn);
    await expect(form).toBeVisible();
    await tid(form, ACCOUNT.switchMode).click();
    await tid(form, ACCOUNT.name).fill("Pat Example");
    await tid(form, ACCOUNT.email).fill(email);
    await tid(form, ACCOUNT.password).fill("a long enough password");
    await tid(form, ACCOUNT.submit).click();
    await tid(form, ACCOUNT.code).fill("000000");
    await tid(form, ACCOUNT.submit).click();
}

/** Completes the stand-in Checkout page if the flow goes through it. */
async function finishCheckout(page: Page): Promise<void> {
    await page.waitForURL(
        (url) => url.pathname === APP_ROUTES.billing || url.href.includes("checkout"),
    );
    if (new URL(page.url()).pathname !== APP_ROUTES.billing) {
        await page.getByRole("button", { name: /pay|subscribe|complete/i }).click();
        await page.waitForURL((url) => url.href.startsWith(app(APP_ROUTES.billing)));
    }
}

async function expectPro(page: Page): Promise<void> {
    await expect(tid(page, BILLING.success)).toBeVisible();
    await expect(tid(page, SHELL.planChip)).toContainText("Pro");
}

surface("X-PRICING-TO-CHECKOUT", () => {
    test.use(STILL);

    test("X-PRICING-TO-CHECKOUT-01 Pro on the site leads through sign-in to Pro in the app", async ({
        page,
    }, info) => {
        pending("SITE-PRICING", "ACCT-EMAIL", "BILL-TRIAL", "BILL-CHECKOUT");
        await page.goto(new URL(SITE_ROUTES.home, URLS.site).href);
        const pro = item(tid(page, SITE.pricing), SITE.plan, ATTR.plan, "pro");
        await tid(pro, SITE.planCta).click();
        await expect(page).toHaveURL((url) => url.href.startsWith(app(APP_ROUTES.signIn)));
        await signUp(page, freshEmail(info));
        // The home page's Pro button is the trial, so no Checkout comes in between.
        await page.waitForURL((url) => url.pathname === APP_ROUTES.billing);
        expect(new URL(page.url()).searchParams.get("trial")).toBe("started");
        await expect(tid(page, SHELL.planChip)).toContainText("Pro trial");
        expect((await me(page.request)).plan).toBe("trial");
        await page.goto(app(APP_ROUTES.library));
        await expect(tid(page, SHELL.planChip)).toContainText("Pro trial");
    });

    test("X-PRICING-TO-CHECKOUT-02 Monthly on the pricing page reaches Checkout as monthly", async ({
        page,
    }, info) => {
        pending("SITE-PRICINGPAGE", "ACCT-EMAIL", "BILL-CHECKOUT");
        await page.goto(new URL(SITE_ROUTES.pricing, URLS.site).href);
        await item(page, SITE.interval, ATTR.value, "monthly").click();
        const pro = item(page, SITE.plan, ATTR.plan, "pro");
        await expect(pro).toContainText("$12");
        await tid(pro, SITE.planCta).click();
        await expect(page).toHaveURL((url) => url.href.startsWith(app(APP_ROUTES.signIn)));
        const checkout = page.waitForRequest(
            (req) => req.method() === "POST" && new URL(req.url()).pathname === API_ROUTES.checkout,
        );
        await signUp(page, freshEmail(info));
        const body = (await checkout).postDataJSON() as { interval?: string };
        expect(body.interval).toBe("monthly");
        await finishCheckout(page);
        // As in BILL-CHECKOUT-02, Pro opens once Stripe's webhook arrives.
        await confirmPayment(page, await me(page.request), "month");
        await expectPro(page);
    });
});
