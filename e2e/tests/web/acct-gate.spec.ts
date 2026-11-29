import type { Page } from "@playwright/test";
import { ATTR, AUTH, DONE, ERROR, PLAYER, SHELL } from "../../src/contract/testids";
import {
    accountWithPassword,
    API_ROUTES,
    APP_ROUTES,
    authForm,
    expect,
    expectAuthPage,
    expectOnSite,
    fetchBadges,
    FIXED_NOW,
    freshContext,
    IDS,
    playLockIt,
    shellScreen,
    signIn,
    setServerTime,
    SheetGrid,
    signInAs,
    signInInForm,
    signOutFromMenu,
    STORAGE,
    stubSite,
    surface,
    test,
    TEST_ROUTES,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-GATE. Every app page needs a session; these journeys start
// signed out unless they sign in themselves. Runs with the auth stand-in.

const password = "correct horse 9";

/** The return path the sign-in page was given, decoded. */
const returnOf = (page: Page) => new URL(page.url()).searchParams.get("return");

/** What waits in this browser for an account, by the storage contract. */
async function outbox(page: Page): Promise<{ account: string; done: Record<string, unknown> }> {
    const raw = await page.evaluate((key) => localStorage.getItem(key), STORAGE.outbox);
    return raw === null
        ? { account: "", done: {} }
        : (JSON.parse(raw) as { account: string; done: Record<string, unknown> });
}

surface("ACCT-GATE", () => {
    test.use({ account: null });

    test("ACCT-GATE-01 a signed-out visit to any app page goes to sign-in with a return path", async ({
        page,
    }) => {
        const paths = [
            APP_ROUTES.library,
            `${APP_ROUTES.unit("formulas")}?q=sum`,
            APP_ROUTES.exercise(IDS.firstOfUnit),
            APP_ROUTES.badges,
            APP_ROUTES.referenceFn("SUMIFS"),
            APP_ROUTES.profile,
            APP_ROUTES.billing,
            "/nothing-here",
        ];
        for (const path of paths) {
            await page.goto(path);
            await expectAuthPage(page, "sign-in");
            expect(new URL(page.url()).pathname, path).toBe(APP_ROUTES.signIn);
            expect(returnOf(page), path).toBe(path === "/" ? null : path);
            await expect(tid(page, SHELL.root)).toHaveCount(0);
        }
    });

    test("ACCT-GATE-02 signing in from the gate returns to the page asked for", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email);
        const exercise = APP_ROUTES.exercise(IDS.firstOfUnit);
        await page.goto(exercise);
        await signInInForm(page, email, password);
        await expect(page).toHaveURL(new RegExp(`${exercise}$`));
        await expect(shellScreen(page)).toHaveAttribute("data-screen", "exercise");
    });

    test("ACCT-GATE-03 a return path that isn't a safe in-app path goes to the library", async ({
        page,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email);
        const unsafe = [
            "https://elsewhere.example/",
            "//elsewhere.example/",
            "/\\elsewhere.example",
            APP_ROUTES.signUp,
            "javascript:alert(1)",
        ];
        for (const value of unsafe) {
            await page.request.post("/api/v1/auth/sign-out");
            await page.goto(`${APP_ROUTES.signIn}?return=${encodeURIComponent(value)}`);
            await signInInForm(page, email, password);
            await expect(shellScreen(page), value).toHaveAttribute("data-screen", "library");
            expect(page.url(), value).toBe(new URL("/", page.url()).href);
        }
    });

    test("ACCT-GATE-04 signed in, an auth page goes to the library or its safe return", async ({
        page,
    }) => {
        await signIn(page, test.info());
        for (const path of [APP_ROUTES.signIn, APP_ROUTES.signUp, APP_ROUTES.forgot]) {
            await page.goto(path);
            await expect(shellScreen(page), path).toHaveAttribute("data-screen", "library");
            expect(new URL(page.url()).pathname, path).toBe("/");
        }
        await page.goto(`${APP_ROUTES.signUp}?return=${encodeURIComponent(APP_ROUTES.badges)}`);
        await expect(shellScreen(page)).toHaveAttribute("data-screen", "badges");
    });

    test("ACCT-GATE-05 signing out goes to the marketing site", async ({ page }) => {
        await stubSite(page);
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.library);
        await expect(shellScreen(page)).toHaveAttribute("data-screen", "library");
        await signOutFromMenu(page);
        await expectOnSite(page);
        expect((await page.request.get(API_ROUTES.me)).status()).toBe(401);
        await page.goto(APP_ROUTES.badges);
        await expectAuthPage(page, "sign-in");
        expect(returnOf(page)).toBe(APP_ROUTES.badges);
    });

    test.describe("a session that ends mid-exercise", () => {
        // The completion after the session ends is refused with a 401 on purpose.
        test.use({
            allowedErrors: [/status of 401 \([^)]*\) \S+\/api\/v1\/progress\/completions/],
        });

        test("ACCT-GATE-06 an expired session keeps the page and the finish, and signs in over it", async ({
            page,
        }) => {
            const email = testEmail(test.info());
            const user = await signIn(page, test.info(), { plan: "pro", password });
            const exercise = APP_ROUTES.exercise(IDS.pro);
            await page.goto(exercise);
            // The body arrives while signed in; the session ends mid-exercise.
            await expect(tid(page, PLAYER.stage)).toBeVisible();
            await expect(tid(page, PLAYER.readOnly)).toHaveCount(0);
            expect((await page.request.post(TEST_ROUTES.expire)).status()).toBe(200);

            await playLockIt(page);
            const lapse = tid(page, AUTH.lapse);
            await expect(lapse).toBeVisible();
            await expect(lapse).toHaveAttribute("data-reason", "expired");
            await expect(lapse.getByRole("heading")).toHaveText("Your session ended");
            await expect(tid(page, DONE.root)).toBeVisible();
            await expect(tid(page, AUTH.root)).toHaveCount(0);
            expect(new URL(page.url()).pathname).toBe(exercise);
            await expect
                .poll(async () => await outbox(page))
                .toMatchObject({
                    account: user.id,
                    done: { [IDS.pro]: expect.anything() as unknown },
                });
            const waiting = (await outbox(page)).done[IDS.pro] as { finishedAt: string };

            // An hour on, so the waiting finish is in the server's past and keeps its own time.
            await setServerTime(page, new Date(FIXED_NOW.getTime() + 3_600_000));
            await expect(tid(lapse, AUTH.email)).toHaveValue(email);
            await tid(lapse, AUTH.password).fill(password);
            await tid(lapse, AUTH.submit).click();
            await expect(lapse).toHaveCount(0);
            expect(new URL(page.url()).pathname).toBe(exercise);
            await expect(tid(page, DONE.root)).toBeVisible();
            await expect
                .poll(async () => (await fetchBadges(page.request)).exercises)
                .toEqual([{ id: IDS.pro, earnedAt: waiting.finishedAt }]);
            await expect.poll(async () => (await outbox(page)).done).toEqual({});
        });
    });

    test.describe("a session that ends while the window is away", () => {
        // Coming back to the window also refreshes progress, which the ended session answers 401.
        test.use({ allowedErrors: [/status of 401 \([^)]*\) \S+\/api\/v1\/progress\b/] });

        test("ACCT-GATE-11 a session that ends mid-step keeps the step and the sheet", async ({
            page,
        }) => {
            await signIn(page, test.info(), { plan: "pro", password });
            await page.goto(APP_ROUTES.exercise(IDS.pro));
            const grid = new SheetGrid(tid(page, PLAYER.stage));
            await grid.enter("D2", "=B2*C2");
            await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
            await tid(page, PLAYER.primary).click();
            await expect(tid(page, PLAYER.stepLabel)).toContainText("Step 2");
            await grid.enter("D3", "=B3*C3");

            expect((await page.request.post(TEST_ROUTES.expire)).status()).toBe(200);
            // Coming back to the window checks the session, which has ended.
            await page.evaluate(() => window.dispatchEvent(new Event("focus")));
            const lapse = tid(page, AUTH.lapse);
            await expect(lapse).toBeVisible();
            await expect(tid(page, AUTH.root)).toHaveCount(0);

            await tid(lapse, AUTH.password).fill(password);
            await tid(lapse, AUTH.submit).click();
            await expect(lapse).toHaveCount(0);
            await expect(tid(page, PLAYER.stepLabel)).toContainText("Step 2");
            await grid.expectRaw("D3", "=B3*C3");
            await expect(tid(page, SHELL.accountButton)).toContainText("AL");
        });

        test("ACCT-GATE-12 Other ways to sign in leaves for sign-in with the page as the return", async ({
            page,
        }) => {
            await signIn(page, test.info(), { password });
            await page.goto(APP_ROUTES.badges);
            await expect(shellScreen(page)).toHaveAttribute("data-screen", "badges");
            expect((await page.request.post(TEST_ROUTES.expire)).status()).toBe(200);
            await page.evaluate(() => window.dispatchEvent(new Event("focus")));
            await tid(page, AUTH.otherWays).click();
            await expectAuthPage(page, "sign-in");
            expect(returnOf(page)).toBe(APP_ROUTES.badges);
            await expect(authForm(page).note).toContainText(/session ended/i);
        });
    });

    test("ACCT-GATE-07 the gate waits for the session check before showing the app", async ({
        page,
    }) => {
        await signIn(page, test.info());
        let release: () => void = () => undefined;
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route("**/api/v1/auth/session", async (route) => {
            await held;
            await route.continue();
        });
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, AUTH.gateWait)).toBeVisible();
        await expect(tid(page, AUTH.gateWait)).toHaveAttribute("aria-busy", "true");
        await expect(tid(page, SHELL.root)).toHaveCount(0);
        release();
        await expect(shellScreen(page)).toHaveAttribute("data-screen", "library");
        await expect(tid(page, AUTH.gateWait)).toHaveCount(0);
    });

    test("ACCT-GATE-10 signed out, the gate shows nothing of the app while it checks", async ({
        page,
    }) => {
        let release: () => void = () => undefined;
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route("**/api/v1/auth/session", async (route) => {
            await held;
            await route.continue();
        });
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, AUTH.gateWait)).toBeVisible();
        await expect(tid(page, SHELL.root)).toHaveCount(0);
        await expect(tid(page, AUTH.root)).toHaveCount(0);
        release();
        await expectAuthPage(page, "sign-in");
        await expect(tid(page, SHELL.root)).toHaveCount(0);
    });

    test.describe("with the API unreachable", () => {
        test.use({
            allowedErrors: [
                /net::ERR_CONNECTION_REFUSED|net::ERR_FAILED|Could not connect to the server|Load failed|NetworkError/,
            ],
        });

        test("ACCT-GATE-08 an unreachable API says so and offers a retry", async ({ page }) => {
            await signIn(page, test.info());
            await page.route("**/api/v1/auth/session", (route) => route.abort("connectionrefused"));
            await page.goto(APP_ROUTES.library);
            const down = tid(page, ERROR.root);
            await expect(down).toContainText("Cellwise can't be reached");
            await expect(tid(page, SHELL.root)).toHaveCount(0);
            expect(new URL(page.url()).pathname).toBe("/");

            await page.unroute("**/api/v1/auth/session");
            await page.evaluate(() => {
                (window as { kept?: boolean }).kept = true;
            });
            await tid(down, ERROR.retry).click();
            await expect(shellScreen(page)).toHaveAttribute("data-screen", "library");
            expect(await page.evaluate(() => (window as { kept?: boolean }).kept)).toBe(true);
        });
    });

    test("ACCT-GATE-09 the harness and the public profile open signed out", async ({
        page,
        playwright,
    }) => {
        const handle = `gate-${test.info().project.name}`;
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, testEmail(test.info(), "owner"), { handle });
        await setup.dispose();

        await page.goto(APP_ROUTES.harnessFormat("guided"));
        await expect(tid(page, SHELL.root)).toBeVisible();
        await expect(tid(page, AUTH.root)).toHaveCount(0);
        // Leaving while the harness still loads its lazy modules makes WebKit report the aborted
        // imports as page errors.
        await page.waitForLoadState("networkidle");

        await page.goto(APP_ROUTES.publicProfile(handle));
        await expect(shellScreen(page)).toHaveAttribute("data-screen", "public-profile");
        await expect(tid(page, AUTH.root)).toHaveCount(0);
    });
});
