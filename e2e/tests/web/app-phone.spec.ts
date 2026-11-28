import { SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    isPhone,
    notWritten,
    pending,
    rail,
    screenHeading,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-PHONE. Every journey is tagged (phone).

test.describe("APP-PHONE The app at phone width", () => {
    pending("APP-PHONE");
    test.beforeEach(({ page }) => {
        test.skip(!isPhone(page), "Phone journeys run at phone width");
    });

    test("APP-PHONE-01 the rail sits at the bottom, with no sideways scroll and 16px gutters", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        const viewport = page.viewportSize() ?? { width: 0, height: 0 };
        const box = await rail(page).boundingBox();
        expect(box, "rail").not.toBeNull();
        expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(viewport.height);
        expect(box?.width).toBe(viewport.width);
        await expect(rail(page).getByText("Library")).toBeVisible();
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect((await screenHeading(page).boundingBox())?.x).toBe(16);
        expect((await tid(page, SHELL.brand).boundingBox())?.x).toBe(16);
    });

    test("APP-PHONE-02 the library's side column stacks above the courses", () => {
        pending("APP-LIBRARY");
        notWritten();
    });

    test("APP-PHONE-03 tapping a cell edits it, clear of the on-screen keyboard", () => {
        pending("APP-EXERCISE");
        notWritten();
    });

    test("APP-PHONE-04 predict, choice and chart-pick steps work by tap", () => {
        pending("FMT-PREDICT", "FMT-CHOICE", "FMT-CHART");
        notWritten();
    });

    test("APP-PHONE-05 a desktop-only format explains it needs a keyboard", () => {
        pending("APP-EXERCISE");
        notWritten();
    });

    test("APP-PHONE-06 badges wrap and profile tallies stack", () => {
        pending("APP-BADGES", "APP-PROFILE");
        notWritten();
    });

    test("APP-PHONE-07 an exercise stacks task, sheet and how-to", () => {
        pending("APP-EXERCISE", "APP-STEPSTRIP");
        notWritten();
    });

    test("APP-PHONE-08 the completion moment fits the width", () => {
        pending("APP-DONE");
        notWritten();
    });

    test("APP-PHONE-09 the reference shows the list, then one function", () => {
        pending("APP-REFERENCE");
        notWritten();
    });

    test("APP-PHONE-10 the account menu fits inside the window", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        const menu = tid(page, SHELL.accountMenu);
        await expect(menu).toBeVisible();
        const box = await menu.boundingBox();
        const width = page.viewportSize()?.width ?? 0;
        expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    });

    test("APP-PHONE-11 in landscape the sheet fits the short height", () => {
        pending("APP-EXERCISE");
        notWritten();
    });

    test("APP-PHONE-12 sign-in and billing fit the width", () => {
        pending("ACCT-SIGNIN", "BILL-CHECKOUT");
        notWritten();
    });
});
