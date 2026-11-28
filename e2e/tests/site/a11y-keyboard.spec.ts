import { GRID, SITE } from "../../src/contract/testids";
import { SITE_ROUTES, expect, isPhone, surface, test, tid } from "../../src/support";
import { expectFocusVisible, tabTo } from "../web/a11y-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-KEYBOARD, for the site. The try-it is the Subtotal
// exercise from .scratchpad/site/kit.js: D2 should hold =B2*C2, which shows $54.00.

test.use({ contextOptions: { reducedMotion: "reduce" } });

surface("A11Y-KEYBOARD", () => {
    test("A11Y-KEYBOARD-07 every site link and control is reachable, and the try-it plays", async ({
        page,
    }) => {
        test.skip(isPhone(page), "Keyboard journeys need a keyboard");
        await page.goto(SITE_ROUTES.home);

        // Every visible link and control outside the try-it grid and the tour iframe.
        const wanted = await page.evaluate(() => {
            const all = document.querySelectorAll<HTMLElement>(
                "a[href], button, summary, input, select, textarea, [tabindex]",
            );
            return [...all]
                .filter((el) => el.tabIndex >= 0 && !el.closest("[data-testid='site-try-grid']"))
                .filter((el) => {
                    const box = el.getBoundingClientRect();
                    return (
                        box.width > 0 &&
                        box.height > 0 &&
                        getComputedStyle(el).visibility === "visible"
                    );
                })
                .map((el, i) => {
                    el.dataset["e2eStop"] = String(i);
                    return String(i);
                });
        });
        expect(wanted.length).toBeGreaterThan(10);

        const reached = new Set<string>();
        for (let i = 0; i < wanted.length * 3 && reached.size < wanted.length; i++) {
            await page.keyboard.press("Tab");
            const stop = await page.evaluate(
                () => (document.activeElement as HTMLElement | null)?.dataset["e2eStop"] ?? null,
            );
            if (stop !== null) {
                reached.add(stop);
                await expectFocusVisible(page);
            }
        }
        expect(
            wanted.filter((stop) => !reached.has(stop)),
            "controls Tab never reached",
        ).toEqual([]);

        // The try-it by keyboard: Tab into the grid, arrow to D2, type, Enter.
        const grid = tid(page, SITE.tryGrid);
        await page.goto(SITE_ROUTES.home);
        await tabTo(page, tid(grid, GRID.body), 200);
        const nameBox = tid(grid, GRID.nameBox);
        for (let i = 0; i < 6 && (await nameBox.innerText()).trim() !== "D2"; i++) {
            const at = (await nameBox.innerText()).trim();
            const [, col = "A", row = "1"] = /^([A-Z])(\d+)$/.exec(at) ?? [];
            if (Number(row) < 2) await page.keyboard.press("ArrowDown");
            else if (Number(row) > 2) await page.keyboard.press("ArrowUp");
            else if (col < "D") await page.keyboard.press("ArrowRight");
            else await page.keyboard.press("ArrowLeft");
        }
        await expect(nameBox).toHaveText("D2");
        await page.keyboard.type("=B2*C2");
        await page.keyboard.press("Enter");
        await expect(tid(page, SITE.tryStatus)).toContainText("Right: $54.00.");
        await expect(tid(page, SITE.tryContinue)).toBeVisible();
    });
});
