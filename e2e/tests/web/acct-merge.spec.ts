import { ACCOUNT } from "../../src/contract/testids";
import {
    accountWithPassword,
    API_ROUTES,
    APP_ROUTES,
    complete,
    daysAfter,
    doneOf,
    expect,
    expectBadgeCount,
    FIXED_NOW,
    forgetAccount,
    freshContext,
    IDS,
    localProgress,
    me,
    openOf,
    progress,
    signInAs,
    signInInForm,
    signOutFromMenu,
    signUpInForm,
    STORAGE,
    surface,
    test,
    testEmail,
    tid,
    fetchBadges,
    playById,
} from "../../src/support";
import type { Completion, LocalProgress, ServerProgress } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-MERGE. Runs with the auth stand-in.

const password = "correct horse 9";
const at = (days: number) => daysAfter(FIXED_NOW, days).toISOString();
const done = (finishedAt: string): Completion => ({ finishedAt });

// A is free; B and C are Pro, so accounts that finish them are on Pro.
const A = IDS.firstOfUnit;
const B = "formulas/joining-text";
const C = "formulas/comparing-values";

surface("ACCT-MERGE", () => {
    test("ACCT-MERGE-01 signing up keeps every local badge and start", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        const local: LocalProgress = {
            version: 1,
            started: { [B]: at(-1), [C]: at(0) },
            done: { [A]: done(at(-2)) },
        };
        await seedProgress(local);

        await page.goto(APP_ROUTES.signIn);
        await signUpInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toContainText("1 badge");

        const server = await progress(page.request);
        expect(Object.keys(doneOf(server))).toEqual([A]);
        expect(openOf(server)).toEqual([B, C].sort());
        await expectBadgeCount(page, 1);
    });

    test("ACCT-MERGE-02 a badge in both keeps the earlier postmark date", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password, plan: "pro" });
        expect((await complete(setup, A, { at: daysAfter(FIXED_NOW, -5) })).status()).toBe(201);
        expect((await complete(setup, B, { at: daysAfter(FIXED_NOW, -4) })).status()).toBe(201);
        await setup.dispose();

        await seedProgress({
            version: 1,
            started: {},
            done: { [B]: done(at(-1)), [C]: done(at(-1)) },
        });
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toBeVisible();

        const server = await progress(page.request);
        expect(Object.keys(doneOf(server)).sort()).toEqual([A, B, C].sort());
        expect(doneOf(server)[B]).toBe(at(-4));
        expect(doneOf(server)[C]).toBe(at(-1));
    });

    test("ACCT-MERGE-03 a merged exercise keeps one row with the earlier finish", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password, plan: "pro" });
        expect((await complete(setup, B, { at: daysAfter(FIXED_NOW, -4) })).status()).toBe(201);
        await setup.dispose();

        await seedProgress({ version: 1, started: {}, done: { [B]: done(at(-1)) } });
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toBeVisible();

        const server = await progress(page.request);
        expect(doneOf(server)[B]).toBe(at(-4));
        expect(server.filter((e) => e.exerciseId === B)).toHaveLength(1);
    });

    test("ACCT-MERGE-04 signing out and in again adds no duplicates", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email, { plan: "pro" });
        const local: LocalProgress = {
            version: 1,
            started: { [C]: at(0) },
            done: { [A]: done(at(-2)), [B]: done(at(-1)) },
        };
        await seedProgress(local);
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toBeVisible();
        const first = await progress(page.request);
        expect(first.filter((e) => e.finishedAt)).toHaveLength(2);

        await signOutFromMenu(page);
        // The same browser progress comes back, as if written again before the second sign-in.
        await page.evaluate(
            ([key, value]) => {
                localStorage.setItem(key, value);
            },
            [STORAGE.progress, JSON.stringify(local)] as const,
        );
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(page).toHaveURL(/\/$/);

        const second = await progress(page.request);
        const rows = (p: ServerProgress) =>
            p
                .map((e) => [e.exerciseId, e.finishedAt])
                .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
        expect(rows(second)).toEqual(rows(first));
    });

    test.describe("a failing merge", () => {
        // The merge answers 500 on purpose.
        test.use({
            allowedErrors: [/status of 500 \([^)]*\) \S+\/api\/v1\/progress\/merge\b/],
        });

        test("ACCT-MERGE-05 a failed merge keeps local progress and retries on the next load", async ({
            page,
            playwright,
            seedProgress,
        }) => {
            const email = testEmail(test.info());
            await forgetAccount(playwright, test.info(), email);
            const local: LocalProgress = {
                version: 1,
                started: { [C]: at(-1) },
                done: { [A]: done(at(-2)) },
            };
            await seedProgress(local);
            await page.route(`**${API_ROUTES.merge}`, (route) =>
                route.fulfill({ status: 500, json: { error: "server" } }),
            );
            await page.goto(APP_ROUTES.signIn);
            await signUpInForm(page, email, password);
            await expect(page).toHaveURL(/\/$/);
            await expect.poll(async () => (await localProgress(page))?.done).toEqual(local.done);
            expect(doneOf(await progress(page.request))).toEqual({});

            await page.unroute(`**${API_ROUTES.merge}`);
            const retried = page.waitForResponse(
                (res) => res.url().endsWith(API_ROUTES.merge) && res.status() === 200,
            );
            await page.reload();
            await retried;
            expect(Object.keys(doneOf(await progress(page.request)))).toEqual([A]);
            expect(openOf(await progress(page.request))).toEqual([C]);
        });
    });

    test("ACCT-MERGE-06 after a merge, signing out starts the browser fresh", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email);
        await seedProgress({ version: 1, started: {}, done: { [A]: done(at(-1)) } });
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toBeVisible();

        await signOutFromMenu(page);
        await expectBadgeCount(page, 0);
        await page.reload();
        await expectBadgeCount(page, 0);
    });

    test("ACCT-MERGE-07 the local keyboard setting goes to an account without one", async ({
        page,
        playwright,
        setKeyboard,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        await setKeyboard("mac");
        await page.goto(APP_ROUTES.signIn);
        await signUpInForm(page, email, password);
        await expect(page).toHaveURL(/\/$/);
        await expect.poll(async () => (await me(page.request)).keyboard).toBe("mac");
    });

    test("ACCT-MERGE-08 on Free, a Pro finish in the browser keeps its open and no badge", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email, { plan: "free" });
        await seedProgress({
            version: 1,
            started: {},
            done: { [A]: done(at(-1)), [B]: done(at(-2)) },
        });
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toBeVisible();

        const server = await progress(page.request);
        expect(Object.keys(doneOf(server))).toEqual([A]);
        expect(openOf(server)).toEqual([B]);
        expect((await fetchBadges(page.request)).exercises.map((b) => b.id)).toEqual([A]);
    });

    test.describe("an account's unsent finish", () => {
        // A's completion is refused at the network on purpose.
        test.use({
            allowedErrors: [
                /(net::ERR_(CONNECTION_REFUSED|FAILED)|Could not connect to the server|WebKit encountered an internal error) \S+\/api\/v1\/progress\/completions/,
            ],
        });

        test("ACCT-MERGE-09 an account's unsent finish never reaches another account", async ({
            page,
            playwright,
        }) => {
            const a = testEmail(test.info(), "a");
            const b = testEmail(test.info(), "b");
            await accountWithPassword(playwright, test.info(), a);
            await accountWithPassword(playwright, test.info(), b);
            await page.goto(APP_ROUTES.signIn);
            await signInInForm(page, a, password);
            await expect(page).toHaveURL(/\/$/);

            await page.route(`**${API_ROUTES.completions}`, (route) =>
                route.abort("connectionrefused"),
            );
            await page.goto(APP_ROUTES.exercise(A));
            await playById(page, A);
            await page.unroute(`**${API_ROUTES.completions}`);

            await signOutFromMenu(page);
            await expectBadgeCount(page, 0);
            expect(Object.keys((await localProgress(page))?.done ?? {})).toEqual([]);

            await page.goto(APP_ROUTES.signIn);
            await signInInForm(page, b, password);
            await expect(page).toHaveURL(/\/$/);
            await expectBadgeCount(page, 0);
            expect(doneOf(await progress(page.request))).toEqual({});

            expect(
                await page.evaluate((key) => localStorage.getItem(key), STORAGE.outbox),
            ).not.toContain(A);
        });
    });
});
