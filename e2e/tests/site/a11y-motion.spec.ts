import type { Locator } from "@playwright/test";
import { ATTR, SITE } from "../../src/contract/testids";
import { SITE_ROUTES, expect, item, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, A11Y-MOTION, for the site. The app's check is in tests/web.

test.use({ contextOptions: { reducedMotion: "reduce" } });

const html = (target: Locator) => target.evaluate((el) => el.innerHTML);

surface("A11Y-MOTION", () => {
    test("A11Y-MOTION-01 with reduced motion the hero, tour and bento keep still", async ({
        page,
    }) => {
        await page.goto(SITE_ROUTES.home);
        await expect(tid(page, SITE.hero)).toBeVisible();
        const tour = page.frameLocator(`[data-testid="${SITE.previewFrame}"]`).locator("body");
        await expect(tour).toBeVisible();
        const cards = ["checked", "keys", "os", "hints"].map((value) =>
            item(page, SITE.featureCard, ATTR.value, value),
        );

        const before = {
            tour: await html(tour),
            cards: await Promise.all(cards.map(html)),
        };
        // Long enough for the tour, the bento cycles and the key sequence to move several times.
        await page.clock.runFor(15_000);

        expect(await html(tour), "the tour stays on its still screen").toBe(before.tour);
        expect(await Promise.all(cards.map(html)), "bento cards stay static").toEqual(before.cards);
        const running = await page.evaluate(
            () => document.getAnimations().filter((a) => a.playState === "running").length,
        );
        expect(running, "no CSS or Web Animations run").toBe(0);
    });
});
