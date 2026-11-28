import type { Page } from "@playwright/test";
import { SHELL, TEACH } from "../../src/contract/testids";
import { expect, surface, test, tid } from "../../src/support";
import { freshContext, testEmail } from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";
import { joinAs, joinCode, TEACH_ROUTES } from "./teach-helpers";

// Ids from .docs/e2e-surfaces.md, TEACH-SETS. Built after launch; reference
// .scratchpad/simple/more.js, initAssign. The fixed clock is Friday 20 November 2026, so a due date
// of 4 December reads "Due Fri 4 Dec".

async function createSet(page: Page, name: string, picks: number) {
    await page.goto(TEACH_ROUTES.sets);
    const root = tid(page, TEACH.setsRoot);
    for (let i = 0; i < picks; i++) {
        await root.getByRole("button", { name: "Add", exact: true }).first().click();
    }
    await tid(root, TEACH.setName).fill(name);
    await tid(root, TEACH.setDue).fill("2026-12-04");
    await tid(root, TEACH.setCreate).click();
    return root;
}

surface("TEACH-SETS", () => {
    test("TEACH-SETS-01 creating a set gives a code and a link to copy", async ({
        page,
        context,
        browserName,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const root = await createSet(page, "Lookups warm-up", 2);

        const share = tid(root, TEACH.setShare);
        await expect(share).toContainText("Set created.");
        await expect(share).toContainText(/[A-Z0-9]{3}-[A-Z0-9]{3}/);
        const set = tid(root, TEACH.setItem).filter({ hasText: "Lookups warm-up" });
        await expect(set).toContainText("2 exercises.");
        await expect(set).toContainText("Due Fri 4 Dec.");

        if (browserName === "chromium") {
            await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        }
        await share.getByRole("button", { name: "Copy link" }).click();
        await expect(tid(page, SHELL.toast)).toContainText("Link copied.");
        if (browserName === "chromium") {
            const code = /[A-Z0-9]{3}-[A-Z0-9]{3}/.exec(await share.innerText())?.[0] ?? "";
            const copied = await page.evaluate(() => navigator.clipboard.readText());
            expect(copied).toMatch(new RegExp(`/s/${code}$`));
        }
    });

    test("TEACH-SETS-02 creating a set with nothing picked asks for an exercise", async ({
        page,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const root = await createSet(page, "Empty", 0);
        await expect(root).toContainText("Add at least one exercise first.");
        await expect(tid(root, TEACH.setItem).filter({ hasText: "Empty" })).toHaveCount(0);
    });

    test("TEACH-SETS-03 a shared set shows learners by exercise with an Earned row", async ({
        page,
        playwright,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const code = await joinCode(page);
        for (const [i, name] of ["Sam Okafor", "Mei Lin"].entries()) {
            const ctx = await freshContext(playwright, test.info());
            await joinAs(ctx, testEmail(test.info(), `learner${String(i)}`), name, code);
            await ctx.dispose();
        }
        const root = await createSet(page, "Formulas you'll use on day one", 3);
        const set = tid(root, TEACH.setItem).filter({ hasText: "Formulas you'll use on day one" });
        const header = set.getByRole("button", { expanded: true });
        await expect(header).toBeVisible();

        const table = set.getByRole("table");
        await expect(table.getByRole("row").filter({ hasText: "Sam Okafor" })).toContainText(
            "Not yet",
        );
        await expect(table.getByRole("row").filter({ hasText: "Mei Lin" })).toBeVisible();
        const earned = table.getByRole("row").filter({ hasText: "Earned" });
        await expect(earned).toContainText("0 of 2");
        await expect(earned.getByRole("cell")).toHaveCount(4);
    });
});
