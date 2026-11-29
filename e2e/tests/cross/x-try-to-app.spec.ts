import { AUTH, PLAYER, SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    APP_ROUTES,
    expect,
    expectAuthPage,
    forgetAccount,
    SheetGrid,
    shellScreen,
    signUpInForm,
    SITE_ROUTES,
    STILL,
    requireStandIns,
    surface,
    test,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, X-TRY-TO-APP. The try-it stays playable without an account;
// Keep going leads through sign-up to the first Formulas exercise, which Free opens.

const FIRST = "formulas/order-of-operations";

surface("X-TRY-TO-APP", () => {
    test.use({ ...STILL, account: null });

    test("X-TRY-TO-APP-01 Keep going leads through sign-up to a free Formulas exercise", async ({
        page,
        playwright,
    }, info) => {
        requireStandIns();
        await page.goto(new URL(SITE_ROUTES.home, URLS.site).href);
        const tryIt = new SheetGrid(tid(page, SITE.try));
        await tryIt.root.scrollIntoViewIfNeeded();
        await tryIt.enter("D2", "=B2*C2");
        await expect(tid(page, SITE.tryStatus)).toContainText("Right: $54.00.");

        await tid(page, SITE.tryContinue).click();
        const signUp = `${APP_ROUTES.signUp}?return=${encodeURIComponent(APP_ROUTES.exercise(FIRST))}`;
        await expect(page).toHaveURL(new URL(signUp, URLS.web).href);
        await expectAuthPage(page, "sign-up");
        await expect(tid(page, AUTH.form)).toBeVisible();

        const email = testEmail(info);
        await forgetAccount(playwright, info, email);
        await signUpInForm(page, email);
        await expect(page).toHaveURL(new URL(APP_ROUTES.exercise(FIRST), URLS.web).href);
        await expect(shellScreen(page)).toHaveAttribute("data-screen", "exercise");
        // A new account is on Free, which opens this one whole: no read-only notice, no upgrade.
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Order of operations");
        await expect(tid(page, PLAYER.root)).toBeVisible();
        await expect(tid(page, PLAYER.readOnly)).toHaveCount(0);
        await expect(tid(page, PLAYER.upgrade)).toHaveCount(0);
    });
});
