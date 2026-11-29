import { BILLING, SHELL, SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    APP_ROUTES,
    emptyProgress,
    expect,
    pending,
    SITE_ROUTES,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-APP-TO-SITE.

const site = (path: string) => new URL(path, URLS.site).href;

surface("X-APP-TO-SITE", () => {
    // These start in the app, which needs an account.
    test.use({ account: "free" });

    test("X-APP-TO-SITE-01 See plans in the upgrade dialog opens site pricing", async ({
        page,
        seedProgress,
    }) => {
        pending("BILL-GATE", "SITE-PRICINGPAGE");
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.unit("formulas"));
        await tid(page, BILLING.lock).first().click();
        const dialog = tid(page, BILLING.upgradeDialog);
        await expect(dialog).toBeVisible();
        await dialog.getByRole("link", { name: "See plans" }).click();
        await expect(page).toHaveURL(site(SITE_ROUTES.pricing));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pricing");
        await expect(tid(page, SITE.plan)).toHaveCount(3);
    });

    test("X-APP-TO-SITE-02 the account menu's legal links open site privacy and terms", async ({
        page,
    }) => {
        pending("SITE-LEGAL");
        for (const [name, path] of [
            ["Privacy", SITE_ROUTES.privacy],
            ["Terms", SITE_ROUTES.terms],
        ] as const) {
            await page.goto(APP_ROUTES.library);
            await tid(page, SHELL.accountButton).click();
            const menu = tid(page, SHELL.accountMenu);
            // Items in the menu button pattern are menu items, links included.
            await menu.getByRole("menuitem", { name, exact: true }).click();
            await expect(page).toHaveURL(site(path));
            await expect(tid(page, SITE.legal)).toBeVisible();
        }
    });
});
