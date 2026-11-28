import { BILLING, DONE } from "../../src/contract/testids";
import { APP_ROUTES, expect, surface, test, tid } from "../../src/support";
import { catalog, doneState, IDS, merge, me } from "../api/api-stand-ins";
import { playLockIt, signIn } from "./acct-helpers";
import { openUpgrade } from "./bill-helpers";
import { catchAnalytics } from "./obs-helpers";

// Ids from .docs/e2e-surfaces.md, OBS-ANALYTICS. The site journeys (-02, -03) are in tests/site.

surface("OBS-ANALYTICS", () => {
    test("OBS-ANALYTICS-01 start, finish, unit badge, trial and checkout send one event each", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "free", trialUsed: false });
        const events = await catchAnalytics(page);

        // Every Formulas exercise but Lock it with $ done, so finishing it earns the unit badge.
        const cat = await catalog(page.request);
        const others = (cat.units.find((u) => u.slug === IDS.unit)?.exercises ?? [])
            .map((e) => e.id)
            .filter((id) => id !== IDS.pro);
        expect((await merge(page.request, doneState(others))).status()).toBe(200);

        await page.goto(APP_ROUTES.library);
        await tid(await openUpgrade(page), BILLING.startTrial).click();
        await expect.poll(async () => (await me(page.request)).trialEndsAt).not.toBeNull();

        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await playLockIt(page);
        await expect(tid(page, DONE.unitBadge)).toBeVisible();

        await page.goto(APP_ROUTES.library);
        await tid(await openUpgrade(page), BILLING.checkout).click();
        await expect(page.getByRole("button", { name: "Pay" })).toBeVisible();

        await expect
            .poll(() => events.map((e) => e.name))
            .toEqual([
                "trial_started",
                "exercise_started",
                "exercise_finished",
                "unit_badge_earned",
                "checkout_started",
            ]);
        for (const event of events) {
            expect(Object.keys(event.props).every((k) => ["exercise", "plan"].includes(k))).toBe(
                true,
            );
            expect(event.props["plan"], event.name).toMatch(/^(free|pro)$/);
        }
        const byName = Object.fromEntries(events.map((e) => [e.name, e.props]));
        expect(byName["exercise_started"]?.["exercise"]).toBe(IDS.pro);
        expect(byName["exercise_finished"]?.["exercise"]).toBe(IDS.pro);
    });
});
