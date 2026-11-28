import { TEACH } from "../../src/contract/testids";
import { expect, surface, test, tid } from "../../src/support";
import { signIn } from "./acct-helpers";
import { joinCode, learnerPage, TEACH_ROUTES } from "./teach-helpers";

// Ids from .docs/e2e-surfaces.md, TEACH-JOIN. Built after launch.

surface("TEACH-JOIN", () => {
    test("TEACH-JOIN-01 a learner joins with the code and the teacher sees them", async ({
        page,
        browser,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const code = await joinCode(page);
        const className = await tid(page, TEACH.classRoot)
            .getByRole("heading", { level: 1 })
            .innerText();

        const learner = await learnerPage(browser, "learner", "Sam Okafor");
        await learner.goto(TEACH_ROUTES.join);
        await tid(learner, TEACH.joinInput).fill(code);
        await learner.getByRole("button", { name: "Join" }).click();
        await expect(learner.getByText(`You joined ${className}.`)).toBeVisible();

        await page.reload();
        await expect(tid(page, TEACH.learnerRow).filter({ hasText: "Sam Okafor" })).toHaveCount(1);
        await learner.context().close();
    });
});
