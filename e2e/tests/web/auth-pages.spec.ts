import { ATTR, AUTH, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    authForm,
    expect,
    expectAuthPage,
    expectNoAxeViolations,
    expectOnSite,
    isPhone,
    stubSite,
    surface,
    tabFromTo,
    test,
    testEmail,
    tid,
} from "../../src/support";
import { URLS } from "../../urls";

// Ids from .docs/e2e-surfaces.md, AUTH-PAGES. The auth pages are full-screen pages outside the app
// shell, so these journeys run signed out.

const PAGES = [
    { path: APP_ROUTES.signIn, screen: "sign-in", title: "Sign in · Cellwise" },
    { path: APP_ROUTES.signUp, screen: "sign-up", title: "Create your account · Cellwise" },
    { path: APP_ROUTES.forgot, screen: "forgot", title: "Reset your password · Cellwise" },
] as const;

surface("AUTH-PAGES", () => {
    test.use({ account: null });

    test("AUTH-PAGES-01 each auth page is its own full-screen page", async ({ page }) => {
        for (const { path, screen, title } of PAGES) {
            await page.goto(path);
            await expectAuthPage(page, screen);
            await expect(page).toHaveTitle(title);
            await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
            for (const id of [SHELL.root, SHELL.topbar, SHELL.rail, SHELL.badgeCount])
                await expect(tid(page, id), `${path} ${id}`).toHaveCount(0);
            await expect(tid(page, SHELL.planChip)).toHaveCount(0);
        }
    });

    test("AUTH-PAGES-02 the green band holds the mark, the line and the sub-line", async ({
        page,
    }) => {
        test.skip(isPhone(page) || (page.viewportSize()?.width ?? 0) <= 1000, "Computer layout");
        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await expect(form.band).toHaveCSS("background-color", "rgb(31, 77, 58)");
        await expect(form.brand).toContainText("Cellwise");
        await expect(form.brand.locator("svg")).toBeVisible();
        await expect(form.band).toContainText(
            "Excel practice in a real sheet, one short exercise at a time",
        );
        await expect(form.band).toContainText(
            /\d+ exercises from cell basics to dynamic arrays and PivotTables, all open from the start\. Finish one and you keep its badge\./,
        );
        const bar = await form.brand.locator("xpath=..").boundingBox();
        expect(Math.round(bar?.height ?? 0)).toBe(64);
        const band = await form.band.boundingBox();
        const panel = await form.form.boundingBox();
        const width = page.viewportSize()?.width ?? 0;
        expect(band?.x).toBe(0);
        expect(Math.round(band?.width ?? 0)).toBe(Math.round(width / 2));
        expect(panel?.x ?? 0).toBeGreaterThan((band?.width ?? 0) - 1);
    });

    test("AUTH-PAGES-03 the logo and Back to the site go to the marketing site", async ({
        page,
    }) => {
        await stubSite(page);
        await page.goto(APP_ROUTES.signIn);
        await authForm(page).brand.click();
        await expectOnSite(page);
        await page.goBack();
        await expectAuthPage(page, "sign-in");
        await expect(authForm(page).backToSite).toHaveText(/Back to the site/);
        await authForm(page).backToSite.click();
        await expectOnSite(page);
    });

    test("AUTH-PAGES-16 Back to the site returns to the site page that led here", async ({
        page,
        baseURL,
    }) => {
        const pricing = new URL("/pricing", URLS.site).href;
        const signIn = new URL(APP_ROUTES.signIn, baseURL ?? URLS.web).href;
        await page.route(pricing, (route) =>
            route.fulfill({
                contentType: "text/html",
                body: `<!doctype html><title>Pricing</title><a referrerpolicy="no-referrer-when-downgrade" href="${signIn}">Log in</a>`,
            }),
        );
        await page.goto(pricing);
        await page.getByRole("link", { name: "Log in" }).click();
        await expectAuthPage(page, "sign-in");
        await expect(authForm(page).backToSite).toHaveAttribute("href", pricing);
        await expect(authForm(page).brand).toHaveAttribute("href", new URL("/", URLS.site).href);
    });

    test("AUTH-PAGES-04 an empty sign-in names each missing field inline", async ({ page }) => {
        const sent: string[] = [];
        page.on("request", (r) => {
            if (r.url().includes("/api/v1/auth/sign-in")) sent.push(r.url());
        });
        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await form.submit.click();
        await expect(form.fieldError("email")).toHaveText("Enter your email address.");
        await expect(form.fieldError("password")).toHaveText("Enter your password.");
        await expect(form.email).toHaveAttribute("aria-invalid", "true");
        await expect(form.password).toHaveAttribute("aria-invalid", "true");
        await expect(form.email).toHaveAccessibleDescription("Enter your email address.");
        await expect(form.password).toHaveAccessibleDescription("Enter your password.");
        await expect(form.email).toBeFocused();
        expect(sent).toEqual([]);
    });

    test("AUTH-PAGES-05 an email without a domain gets a specific message", async ({ page }) => {
        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await form.email.fill("ada@");
        await form.password.fill("anything at all");
        await form.submit.click();
        await expect(form.fieldError("email")).toHaveText(
            "Enter an email address like name@example.com.",
        );
        await expect(form.fieldError("password")).toHaveCount(0);
        await form.email.pressSequentially("example.com");
        await expect(form.fieldError("email")).toHaveCount(0);
    });

    test("AUTH-PAGES-06 an empty sign-up names each field, and a short password", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.signUp);
        const form = authForm(page);
        await expect(form.password).toHaveAccessibleDescription("Use at least 8 characters.");
        await form.submit.click();
        await expect(form.fieldError("name")).toHaveText("Enter your name.");
        await expect(form.fieldError("email")).toHaveText("Enter your email address.");
        await expect(form.fieldError("password")).toHaveText("Use at least 8 characters.");
        await expect(form.name).toBeFocused();

        await form.name.fill("Ada Lovelace");
        await form.email.fill(testEmail(test.info()));
        await form.password.fill("short");
        await form.submit.click();
        await expect(form.fieldError("password")).toHaveText("Use at least 8 characters.");
        await expect(form.password).toBeFocused();
        await expectAuthPage(page, "sign-up");
    });

    test("AUTH-PAGES-07 Forgot your password carries the email and the return path", async ({
        page,
    }) => {
        await page.goto(`${APP_ROUTES.signIn}?return=${encodeURIComponent(APP_ROUTES.badges)}`);
        const form = authForm(page);
        await form.email.fill("ada@example.test");
        await form.forgot.click();
        await expectAuthPage(page, "forgot");
        await expect(page).toHaveURL(/\/forgot-password\?return=%2Fbadges$/);
        await expect(form.email).toHaveValue("ada@example.test");
        await form.toSignIn.click();
        await expectAuthPage(page, "sign-in");
        await expect(page).toHaveURL(/\/sign-in\?return=%2Fbadges$/);
    });

    test("AUTH-PAGES-08 the reset steps name each missing field", async ({ page }) => {
        await page.goto(APP_ROUTES.forgot);
        const form = authForm(page);
        await form.submit.click();
        await expect(form.fieldError("email")).toHaveText("Enter your email address.");
        await form.email.fill(testEmail(test.info()));
        await form.submit.click();
        await expectAuthPage(page, "reset");
        await expect(form.note).toContainText("If ");
        await expect(form.code).toBeFocused();
        await form.password.fill("short");
        await form.submit.click();
        await expect(form.fieldError("code")).toHaveText("Enter the code from the email.");
        await expect(form.fieldError("password")).toHaveText("Use at least 8 characters.");
    });

    test("AUTH-PAGES-09 Show reveals the password and Hide covers it again", async ({ page }) => {
        await page.goto(APP_ROUTES.signIn);
        const form = authForm(page);
        await form.password.fill("correct horse 9");
        await expect(form.password).toHaveAttribute("type", "password");
        await expect(form.showPassword).toHaveAccessibleName("Show password");
        await form.showPassword.click();
        await expect(form.password).toHaveAttribute("type", "text");
        await expect(form.showPassword).toHaveAttribute("aria-pressed", "true");
        await expect(form.showPassword).toHaveAccessibleName("Hide password");
        await form.showPassword.click();
        await expect(form.password).toHaveAttribute("type", "password");
    });

    test("AUTH-PAGES-10 links between the pages keep the return path", async ({ page }) => {
        const back = encodeURIComponent(APP_ROUTES.badges);
        await page.goto(`${APP_ROUTES.signIn}?return=${back}`);
        await expect(authForm(page).toSignUp).toHaveAttribute(
            "href",
            `${APP_ROUTES.signUp}?return=${back}`,
        );
        await authForm(page).toSignUp.click();
        await expectAuthPage(page, "sign-up");
        await expect(authForm(page).toSignIn).toHaveAttribute(
            "href",
            `${APP_ROUTES.signIn}?return=${back}`,
        );
    });

    test("AUTH-PAGES-11 at phone width the band is a short header above the form", async ({
        page,
    }) => {
        test.skip(!isPhone(page), "Phone layout");
        for (const { path, screen } of PAGES) {
            await page.goto(path);
            await expectAuthPage(page, screen);
            const form = authForm(page);
            const band = await form.band.boundingBox();
            const panel = await form.form.boundingBox();
            expect(band?.height ?? 0, path).toBeLessThan(80);
            expect(panel?.y ?? 0, path).toBeGreaterThan((band?.y ?? 0) + (band?.height ?? 0));
            expect(panel?.x, path).toBe(16);
            await expect(form.brand).toBeVisible();
            await expect(form.backToSite).toBeVisible();
            const scroll = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );
            expect(scroll, path).toBe(0);
        }
    });

    test.describe("keyboard", () => {
        // The wrong password is answered 401, which the browser logs as it should.
        test.use({ allowedErrors: [/status of 401 \([^)]*\) \S+\/api\/v1\/auth\/sign-in/] });

        test("AUTH-PAGES-12 the sign-in page works from the keyboard alone", async ({ page }) => {
            test.skip(isPhone(page), "Keyboard journey");
            await page.goto(APP_ROUTES.signIn);
            const form = authForm(page);
            const order = [
                form.brand,
                form.backToSite,
                form.google,
                form.email,
                form.forgot,
                form.password,
                form.showPassword,
                form.submit,
                form.toSignUp,
            ];
            // From the top of the page; WebKit on macOS reaches links only with Option+Tab.
            for (const chord of ["Tab", "Alt+Tab"]) {
                await page.evaluate(() => {
                    (document.activeElement as HTMLElement | null)?.blur();
                });
                await page.keyboard.press(chord);
                if (await form.brand.evaluate((el) => el === document.activeElement)) break;
            }
            let from = form.brand;
            for (const target of order) {
                if (target !== form.brand) await tabFromTo(page, from, target, 1);
                await expect(target).toBeFocused();
                const ring = await target.evaluate((el) => {
                    const style = getComputedStyle(el);
                    return style.outlineStyle !== "none" || style.boxShadow !== "none";
                });
                expect(ring).toBe(true);
                from = target;
            }
            await form.email.focus();
            await page.keyboard.type("nobody@example.test");
            await form.password.focus();
            await page.keyboard.type("not the password");
            const answer = page.waitForResponse("**/api/v1/auth/sign-in");
            await page.keyboard.press("Enter");
            expect((await answer).status()).toBe(401);
            await expect(form.error).toBeVisible();
        });
    });

    test.describe("axe", () => {
        // A wrong code is answered 400, which the browser logs as it should.
        test.use({ allowedErrors: [/status of 40[01] \([^)]*\) \S+\/api\/v1\/auth\//] });

        test("AUTH-PAGES-13 every auth page and step passes axe, with and without errors", async ({
            page,
        }) => {
            for (const { path } of PAGES) {
                await page.goto(path);
                await expectNoAxeViolations(page);
                await authForm(page).submit.click();
                await expect(tid(page, AUTH.fieldError).first()).toBeVisible();
                await expectNoAxeViolations(page);
            }
            await page.goto(APP_ROUTES.signUp);
            const form = authForm(page);
            await form.name.fill("Ada Lovelace");
            await form.email.fill(testEmail(test.info()));
            await form.password.fill("correct horse 9");
            await form.submit.click();
            await expectAuthPage(page, "verify");
            await expectNoAxeViolations(page);
            await form.code.fill("1");
            await form.submit.click();
            await expect(form.fieldError("code")).toBeVisible();
            await expectNoAxeViolations(page);
        });
    });

    test("AUTH-PAGES-14 a plan button's return path says what follows sign-up", async ({
        page,
    }) => {
        const trial = encodeURIComponent("/billing?start=trial");
        await page.goto(`${APP_ROUTES.signUp}?return=${trial}`);
        await expect(authForm(page).note).toHaveText(
            "Your 14-day Pro trial starts as soon as you're signed in.",
        );
        const monthly = encodeURIComponent("/billing?start=checkout&interval=monthly");
        await page.goto(`${APP_ROUTES.signUp}?return=${monthly}`);
        await expect(authForm(page).note).toHaveText(
            "Once you're signed in, you'll go to checkout for Pro, billed monthly.",
        );

        // The code step keeps saying it, and so does sign-in.
        const form = authForm(page);
        await form.name.fill("Ada Lovelace");
        await form.email.fill(testEmail(test.info(), "intent"));
        await form.password.fill("correct horse 9");
        await form.submit.click();
        await expectAuthPage(page, "verify");
        await expect(form.note).toHaveText(
            "Once you're signed in, you'll go to checkout for Pro, billed monthly.",
        );
        await page.goto(`${APP_ROUTES.signIn}?return=${trial}`);
        await expect(authForm(page).note).toHaveText(
            "Your 14-day Pro trial starts as soon as you're signed in.",
        );
    });

    test.describe("reduced motion", () => {
        test.use({ contextOptions: { reducedMotion: "reduce" } });

        test("AUTH-PAGES-15 the Google return page holds still with reduced motion", async ({
            page,
        }) => {
            await page.route("**/api/v1/auth/session", () => new Promise(() => undefined));
            await page.goto(APP_ROUTES.googleReturn);
            await expectAuthPage(page, "google");
            await expect(page.getByRole("heading", { level: 1 })).toHaveText("Signing you in");
            const line = page.locator(".au-wait span");
            await expect(line).toHaveCSS("animation-name", "none");
            await expect(tid(page, AUTH.root)).toHaveAttribute(ATTR.screen, "google");
        });
    });
});
