import type { Browser, Page } from "@playwright/test";
import { ATTR, LIBRARY, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    fetchBadges,
    expect,
    expectBadgeCount,
    finishLockIt,
    daysAfter,
    FIXED_NOW,
    IDS,
    item,
    playLockIt,
    openOf,
    API_ROUTES,
    progress,
    setServerTime,
    signIn,
    signInAs,
    surface,
    test,
    testEmail,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-SYNC. Two browser contexts stand for two devices signed in
// to one account. Lock it with $ is a Pro exercise, so the account is on Pro.

async function secondDevice(browser: Browser, email: string): Promise<Page> {
    const baseURL = test.info().project.use.baseURL;
    const context = await browser.newContext(baseURL ? { baseURL } : {});
    const page = await context.newPage();
    await page.clock.install({ time: FIXED_NOW });
    await setServerTime(page, FIXED_NOW);
    await signInAs(page.request, email, { reset: false });
    return page;
}

surface("ACCT-SYNC", () => {
    test("ACCT-SYNC-01 a badge earned on one device shows on the other", async ({
        page,
        browser,
    }) => {
        await signIn(page, test.info(), { plan: "pro" });
        const other = await secondDevice(browser, testEmail(test.info()));
        await other.goto(APP_ROUTES.library);
        await expectBadgeCount(other, 0);

        await finishLockIt(page);
        await expectBadgeCount(page, 1);
        await other.reload();
        await expectBadgeCount(other, 1);
        await other.context().close();
    });

    test("ACCT-SYNC-02 a start on one device shows in Continue on the other", async ({
        page,
        browser,
    }) => {
        await signIn(page, test.info());
        const other = await secondDevice(browser, testEmail(test.info()));
        await page.goto(APP_ROUTES.exercise(IDS.firstOfUnit));
        await expect
            .poll(async () => openOf(await progress(page.request)))
            .toEqual([IDS.firstOfUnit]);

        await other.goto(APP_ROUTES.library);
        const cont = tid(other, LIBRARY.continueCard);
        await expect(
            item(cont, LIBRARY.continueItem, ATTR.exercise, IDS.firstOfUnit),
        ).toBeVisible();
        await other.context().close();
    });

    test("ACCT-SYNC-03 finishing on both at once makes one badge with the earlier date", async ({
        page,
        browser,
    }) => {
        await signIn(page, test.info(), { plan: "pro" });
        const other = await secondDevice(browser, testEmail(test.info()));
        // The second device finishes an hour later by the server's clock.
        await setServerTime(other, daysAfter(FIXED_NOW, 1 / 24));
        await Promise.all([
            page.goto(APP_ROUTES.exercise(IDS.pro)),
            other.goto(APP_ROUTES.exercise(IDS.pro)),
        ]);
        const finished = (p: Page) =>
            p.waitForResponse(
                (res) => res.url().endsWith(API_ROUTES.completions) && res.status() === 201,
            );
        await Promise.all([finished(page), finished(other), playLockIt(page), playLockIt(other)]);

        const rows = (await progress(page.request)).filter((e) => e.exerciseId === IDS.pro);
        expect(rows).toHaveLength(1);
        expect(rows[0]?.finishedAt).toBe(FIXED_NOW.toISOString());
        const earned = await fetchBadges(page.request);
        expect(earned.exercises).toEqual([{ id: IDS.pro, earnedAt: FIXED_NOW.toISOString() }]);
        await other.context().close();
    });

    test("ACCT-SYNC-04 a keyboard or name change reaches the other device on reload", async ({
        page,
        browser,
    }) => {
        await signIn(page, test.info(), { keyboard: "windows", name: "Ada Lovelace" });
        const other = await secondDevice(browser, testEmail(test.info()));
        await other.goto(APP_ROUTES.profile);
        await expect(item(other, SETTINGS.keyboardOption, ATTR.value, "win")).toHaveAttribute(
            ATTR.state,
            "on",
        );

        await page.goto(APP_ROUTES.profile);
        await item(page, SETTINGS.keyboardOption, ATTR.value, "mac").click();
        const name = tid(page, SETTINGS.name);
        await name.fill("Grace Hopper");
        await name.press("Enter");
        await expect(tid(page, SHELL.syncStatus)).toContainText(/Saved/);

        await other.reload();
        await expect(item(other, SETTINGS.keyboardOption, ATTR.value, "mac")).toHaveAttribute(
            ATTR.state,
            "on",
        );
        await expect(tid(other, SETTINGS.name)).toHaveValue("Grace Hopper");
        await expect(tid(other, SHELL.accountButton)).toContainText("GH");
        await other.context().close();
    });

    test.describe("a failing save", () => {
        // A completion is refused at the network on purpose.
        test.use({
            allowedErrors: [
                /(net::ERR_(CONNECTION_REFUSED|FAILED)|Could not connect to the server|WebKit encountered an internal error) \S+\/api\/v1\/progress\/completions/,
            ],
        });

        test("ACCT-SYNC-05 the sync status shows saving, saved, and a failure it will retry", async ({
            page,
        }) => {
            await signIn(page, test.info(), { plan: "pro" });
            const status = tid(page, SHELL.syncStatus);
            const gate: { open?: () => void } = {};
            const held = new Promise<void>((resolve) => {
                gate.open = resolve;
            });
            await page.route("**/api/v1/progress/completions", async (route) => {
                await held;
                await route.continue();
            });
            await finishLockIt(page);
            await expect(status).toContainText(/Saving/);
            gate.open?.();
            await expect(status).toContainText(/Saved/);

            await page.unroute("**/api/v1/progress/completions");
            await page.route("**/api/v1/progress/completions", (route) =>
                route.abort("connectionrefused"),
            );
            await finishLockIt(page);
            await expect(status).toContainText(/saved here/i);
            await expect(status).toContainText(/sync/i);
        });
    });
});
