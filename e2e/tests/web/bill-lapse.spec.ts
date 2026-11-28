import type { Page } from "@playwright/test";
import { ACCOUNT, ATTR, BADGE, BADGES, LIBRARY, PLAYER, PROFILE } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    complete,
    expect,
    FIXED_NOW,
    IDS,
    item,
    selector,
    SheetGrid,
    signIn,
    surface,
    test,
    TEST_HEADERS,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, BILL-LAPSE. A Pro account earns a Pro badge, then the stand-in
// ends the plan.

async function lapse(page: Page, extra: { handle?: string } = {}) {
    await signIn(page, test.info(), { plan: "pro", ...extra });
    expect((await complete(page.request, IDS.pro)).status()).toBe(201);
    await signIn(page, test.info(), { plan: "free", reset: false });
}

async function expectReadOnly(page: Page) {
    await expect(tid(page, PLAYER.task)).toBeVisible();
    await new SheetGrid(tid(page, PLAYER.stage)).ready();
    await expect(tid(page, PLAYER.readOnly)).toBeVisible();
    await expect(
        tid(page, PLAYER.readOnly).getByRole("link", { name: /Upgrade|See plans/ }),
    ).toBeVisible();
    await expect(tid(page, PLAYER.primary)).toHaveCount(0);
}

surface("BILL-LAPSE", () => {
    test("BILL-LAPSE-01 every badge is kept on badges, profile and the public profile", async ({
        page,
    }) => {
        const handle = `lapse-${test.info().project.name}`;
        await lapse(page, { handle });

        await page.goto(APP_ROUTES.badges);
        await expect(item(page, BADGES.wallItem, ATTR.exercise, IDS.pro)).toHaveAttribute(
            ATTR.state,
            "earned",
        );
        await expect(tid(page, BADGES.tallyExercise)).toContainText(/\b1\b/);
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, PROFILE.countExercise)).toContainText(/\b1\b/);
        await page.goto(APP_ROUTES.publicProfile(handle));
        const earned = `${selector(BADGE.art, ATTR.badge, "exercise")}[${ATTR.state}="earned"]`;
        // The one Pro badge, which the profile shows both pinned and under recent badges.
        const badges = tid(page, ACCOUNT.publicProfile).locator(earned);
        await expect(badges.first()).toBeVisible();
        const names = await badges.evaluateAll((nodes) =>
            nodes.map((n) => n.getAttribute("aria-label")),
        );
        expect(new Set(names).size).toBe(1);
    });

    test("BILL-LAPSE-02 a finished Pro exercise opens read-only with its badge earned", async ({
        page,
    }) => {
        await lapse(page);
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await expectReadOnly(page);
        await expect(tid(page, PLAYER.badgeChip)).toHaveText(/Badge earned/);
    });

    test("BILL-LAPSE-03 an unfinished Pro exercise opens read-only too", async ({ page }) => {
        await lapse(page);
        await page.goto(APP_ROUTES.exercise(IDS.proSecond));
        await expectReadOnly(page);
        await expect(tid(page, PLAYER.badgeChip)).not.toHaveText(/Badge earned/);
    });

    test("BILL-LAPSE-04 a started Pro exercise leaves Continue", async ({ page }) => {
        await signIn(page, test.info(), { plan: "pro" });
        const start = await page.request.post(API_ROUTES.starts, {
            data: { exerciseId: IDS.proSecond },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        expect(start.status()).toBe(201);
        await page.goto(APP_ROUTES.library);
        const cont = tid(page, LIBRARY.continueCard);
        await expect(item(cont, LIBRARY.continueItem, ATTR.exercise, IDS.proSecond)).toBeVisible();

        await signIn(page, test.info(), { plan: "free", reset: false });
        // A free exercise started later shows once the account's progress has arrived.
        const free = await page.request.post(API_ROUTES.starts, {
            data: { exerciseId: IDS.firstOfUnit },
            headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
        });
        expect(free.status()).toBe(201);
        await page.reload();
        // "A good first one" would list it too, so wait for the Continue heading.
        const card = tid(page, LIBRARY.continueCard);
        await expect(card.getByRole("heading")).toHaveText("Continue");
        await expect(
            item(card, LIBRARY.continueItem, ATTR.exercise, IDS.firstOfUnit),
        ).toBeVisible();
        await expect(item(page, LIBRARY.continueItem, ATTR.exercise, IDS.proSecond)).toHaveCount(0);
    });
});
