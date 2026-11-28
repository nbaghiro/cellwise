import { TEACH } from "../../src/contract/testids";
import { expect, surface, test, tid } from "../../src/support";
import { catalog, freshContext, testEmail } from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";
import { joinAs, joinCode, TEACH_ROUTES } from "./teach-helpers";

// Ids from .docs/e2e-surfaces.md, TEACH-CLASS. Built after launch; reference
// .scratchpad/simple/more.js, initClass.

const learners = ["Sam Okafor", "Mei Lin", "Priya Nair"];

surface("TEACH-CLASS", () => {
    test("TEACH-CLASS-01 the class page shows the class, code, note and learners by unit", async ({
        page,
        playwright,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const code = await joinCode(page);
        for (const [i, name] of learners.entries()) {
            const ctx = await freshContext(playwright, test.info());
            await joinAs(ctx, testEmail(test.info(), `learner${String(i)}`), name, code);
            await ctx.dispose();
        }

        await page.goto(TEACH_ROUTES.class);
        const root = tid(page, TEACH.classRoot);
        await expect(root.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(root).toContainText(`${String(learners.length)} learners`);
        await expect(tid(root, TEACH.joinCode)).toHaveText(code);
        await expect(root).toContainText("Nothing is locked for your learners.");

        const table = tid(root, TEACH.classTable);
        await expect(tid(table, TEACH.learnerRow)).toHaveCount(learners.length);
        for (const name of learners) {
            await expect(tid(table, TEACH.learnerRow).filter({ hasText: name })).toHaveCount(1);
        }
        const headers = table.getByRole("columnheader");
        await expect(headers.first()).toHaveText("Learner");
        for (const unit of (await catalog(page.request)).units) {
            await expect(headers.filter({ hasText: unit.title })).toHaveCount(1);
        }
    });

    test("TEACH-CLASS-02 selecting a learner shows their badges, and arrows move on", async ({
        page,
        playwright,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const code = await joinCode(page);
        for (const [i, name] of learners.slice(0, 2).entries()) {
            const ctx = await freshContext(playwright, test.info());
            await joinAs(ctx, testEmail(test.info(), `learner${String(i)}`), name, code);
            await ctx.dispose();
        }

        await page.goto(TEACH_ROUTES.class);
        const rows = tid(page, TEACH.learnerRow);
        const panel = tid(page, TEACH.learnerPanel);
        const firstName = (await rows.nth(0).innerText()).split("\n")[0]?.trim() ?? "";
        const secondName = (await rows.nth(1).innerText()).split("\n")[0]?.trim() ?? "";
        await rows.nth(0).click();
        await expect(panel.getByRole("heading")).toHaveText(firstName);
        await expect(panel).toContainText("Exercise badges");
        await expect(panel).toContainText("Unit badges");

        await page.keyboard.press("ArrowDown");
        await expect(rows.nth(1)).toBeFocused();
        await expect(panel.getByRole("heading")).toHaveText(secondName);
        await page.keyboard.press("ArrowUp");
        await expect(rows.nth(0)).toBeFocused();
        await expect(panel.getByRole("heading")).toHaveText(firstName);
    });
});
