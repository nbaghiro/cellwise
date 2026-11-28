import { ATTR, BADGE, DONE, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, SheetGrid, surface, test, tid } from "../../src/support";
import { IDS } from "../api/api-stand-ins";
import { playLockIt, signIn } from "./acct-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-MOTION. A11Y-MOTION-01 (the site) is in tests/site.

test.use({ contextOptions: { reducedMotion: "reduce" } });

const running = () => document.getAnimations().filter((a) => a.playState === "running").length;

surface("A11Y-MOTION", () => {
    test("A11Y-MOTION-02 with reduced motion the app keeps still and shows each change", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "pro" });
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();

        // A wrong formula: the miss shows in words, without a shake.
        await grid.enter("D2", "=B2+C2");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, /live|bad/);
        expect(await page.evaluate(running), "no shake").toBe(0);

        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await playLockIt(page);
        const badge = tid(page, DONE.badge);
        await expect(badge).toBeVisible();
        await expect(tid(badge, BADGE.art)).toHaveAttribute(ATTR.state, "earned");
        expect(await page.evaluate(running), "no burst or stamp motion").toBe(0);
        await page.clock.runFor(2000);
        expect(await page.evaluate(running)).toBe(0);
    });
});
