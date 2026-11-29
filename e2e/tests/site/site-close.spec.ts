import { SITE } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    expectAppLink,
    expectClearOfNav,
    openHome,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-CLOSE.

surface("SITE-CLOSE", () => {
    test.use(STILL);

    test("SITE-CLOSE-01 the closing band spans the page with two buttons", async ({ page }) => {
        await openHome(page);
        const close = tid(page, SITE.close);
        await expect(close.getByRole("heading", { level: 2 })).toHaveText(
            "Open any exercise and start",
        );
        await expect(close).toContainText(
            "The Excel starter course is free, and so is the first exercise of every unit.",
        );
        await expect(tid(close, SITE.closeStart)).toHaveText("Start for free");
        await expect(tid(close, SITE.closePricing)).toHaveText("See pricing");
        // The band is the nearest ancestor with a fill; it runs edge to edge.
        const widths = await close.evaluate((el) => {
            let band: Element | null = el;
            while (band && getComputedStyle(band).backgroundColor === "rgba(0, 0, 0, 0)") {
                band = band.parentElement;
            }
            return {
                band: band?.getBoundingClientRect().width ?? 0,
                page: document.documentElement.clientWidth,
            };
        });
        expect(Math.abs(widths.band - widths.page)).toBeLessThanOrEqual(1);
    });

    test("SITE-CLOSE-02 Start opens the app's sign-up, See pricing scrolls to plans", async ({
        page,
    }) => {
        await openHome(page);
        const close = tid(page, SITE.close);
        await expectAppLink(tid(close, SITE.closeStart), APP_ROUTES.signUp);
        await tid(close, SITE.closePricing).click();
        await expect(page).toHaveURL(/#pricing$/);
        await expectClearOfNav(page, tid(page, SITE.pricing).getByRole("heading", { level: 2 }));
    });
});
