import { BILLING, PLAYER, TEACH } from "../../src/contract/testids";
import { APP_ROUTES, expect, surface, test, tid } from "../../src/support";
import { IDS } from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";
import { joinCode, learnerPage, TEACH_API, TEACH_ROUTES } from "./teach-helpers";

// Ids from .docs/e2e-surfaces.md, TEACH-LEARNER. Built after launch. The fixed clock is Friday
// 20 November 2026, so a due date of 4 December reads "Due Fri 4 Dec".

surface("TEACH-LEARNER", () => {
    test("TEACH-LEARNER-01 a class set shows on the learner's library as a suggestion", async ({
        page,
        browser,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const code = await joinCode(page);
        const learner = await learnerPage(browser, "learner", "Sam Okafor");
        const joined = await learner.request.post(TEACH_API.join, { data: { code } });
        expect(joined.status()).toBe(200);

        await page.goto(TEACH_ROUTES.sets);
        const root = tid(page, TEACH.setsRoot);
        await root.getByRole("button", { name: "Add", exact: true }).first().click();
        await tid(root, TEACH.setName).fill("Lookups warm-up");
        await tid(root, TEACH.setDue).fill("2026-12-04");
        await tid(root, TEACH.setCreate).click();
        await expect(tid(root, TEACH.setShare)).toContainText("Set created.");

        await learner.goto(APP_ROUTES.library);
        const suggested = tid(learner, TEACH.suggested);
        await expect(suggested).toContainText("Lookups warm-up");
        await expect(suggested).toContainText("Due Fri 4 Dec");

        // A suggestion locks nothing: an exercise outside the set still opens.
        await learner.goto(APP_ROUTES.exercise(IDS.pro));
        await expect(tid(learner, PLAYER.stage)).toBeVisible();
        await expect(tid(learner, PLAYER.readOnly)).toHaveCount(0);
        await expect(tid(learner, BILLING.lock)).toHaveCount(0);
        await learner.context().close();
    });
});
