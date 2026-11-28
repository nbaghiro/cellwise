import { ACCOUNT } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    expect,
    FIXED_NOW,
    personaProgress,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Completion, LocalProgress } from "../../src/support";
import {
    catalog,
    complete,
    daysAfter,
    earnedBadges,
    freshContext,
    IDS,
    me,
    outline,
    progress,
    signInAs,
    testEmail,
} from "../api/api-stand-ins";
import {
    accountWithPassword,
    expectBadgeCount,
    forgetAccount,
    localProgress,
    signInInForm,
    signOutFromMenu,
    signUpInForm,
} from "./acct-helpers";

// Ids from .docs/e2e-surfaces.md, ACCT-MERGE. Runs with the auth stand-in.

const password = "correct horse 9";
const at = (days: number) => daysAfter(FIXED_NOW, days).toISOString();
const done = (finishedAt: string, hints = 0, seconds = 120): Completion => ({
    finishedAt,
    hints,
    seconds,
    firstTry: hints === 0,
});

// A, B and C: three free exercises.
const A = IDS.starterExercise;
const B = IDS.starterSecond;
const C = IDS.firstOfUnit;

surface("ACCT-MERGE", () => {
    test("ACCT-MERGE-01 signing up keeps every local badge and start", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        await forgetAccount(playwright, test.info(), email);
        const cat = await catalog(page.request);
        const local = personaProgress("midway", await outline(page.request));
        await seedProgress(local);

        await page.goto(APP_ROUTES.signIn);
        await signUpInForm(page, email, password);
        const kept = earnedBadges(local, cat);
        await expect(tid(page, ACCOUNT.mergeNotice)).toContainText(`${String(kept)} badges`);

        const server = await progress(page.request);
        expect(Object.keys(server.done).sort()).toEqual(Object.keys(local.done).sort());
        expect(Object.keys(server.started).sort()).toEqual(Object.keys(local.started).sort());
        await expectBadgeCount(page, kept);
    });

    test("ACCT-MERGE-02 a badge in both keeps the earlier postmark date", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password });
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
        expect(Object.keys(server.done).sort()).toEqual([A, B, C].sort());
        expect(server.done[B]?.finishedAt).toBe(at(-4));
        expect(server.done[C]?.finishedAt).toBe(at(-1));
    });

    test("ACCT-MERGE-03 the earliest completion is the badge row; later ones are kept", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        const setup = await freshContext(playwright, test.info());
        await signInAs(setup, email, { password });
        const early = { at: daysAfter(FIXED_NOW, -4), hints: 0, seconds: 100, firstTry: true };
        expect((await complete(setup, B, early)).status()).toBe(201);
        await setup.dispose();

        await seedProgress({ version: 1, started: {}, done: { [B]: done(at(-1), 2, 300) } });
        await page.goto(APP_ROUTES.signIn);
        await signInInForm(page, email, password);
        await expect(tid(page, ACCOUNT.mergeNotice)).toBeVisible();

        const server = await progress(page.request);
        expect(server.done[B]).toEqual(done(at(-4), 0, 100));
        const rows = server.completions
            .filter((c) => c.exercise === B)
            .map((c) => [c.finishedAt, c.hints, c.seconds]);
        expect(rows).toEqual(
            expect.arrayContaining([
                [at(-4), 0, 100],
                [at(-1), 2, 300],
            ]),
        );
        expect(rows).toHaveLength(2);
    });

    test("ACCT-MERGE-04 signing out and in again adds no duplicates", async ({
        page,
        playwright,
        seedProgress,
    }) => {
        const email = testEmail(test.info());
        await accountWithPassword(playwright, test.info(), email);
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
        expect(first.completions).toHaveLength(2);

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
        expect(second.completions).toHaveLength(2);
        expect(second.done).toEqual(first.done);
        expect(second.started).toEqual(first.started);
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
            started: {},
            done: { [A]: done(at(-2)), [C]: done(at(-1)) },
        };
        await seedProgress(local);
        await page.route(`**${API_ROUTES.merge}`, (route) =>
            route.fulfill({ status: 500, json: { error: "server" } }),
        );
        await page.goto(APP_ROUTES.signIn);
        await signUpInForm(page, email, password);
        await expect(page).toHaveURL(/\/$/);
        await expect.poll(async () => (await localProgress(page))?.done).toEqual(local.done);
        expect((await progress(page.request)).done).toEqual({});

        await page.unroute(`**${API_ROUTES.merge}`);
        const retried = page.waitForResponse(
            (res) => res.url().endsWith(API_ROUTES.merge) && res.status() === 200,
        );
        await page.reload();
        await retried;
        expect(Object.keys((await progress(page.request)).done).sort()).toEqual([A, C].sort());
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
});
