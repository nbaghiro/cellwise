import { BILLING, TEACH } from "../../src/contract/testids";
import { APP_ROUTES, expect, surface, test, tid } from "../../src/support";
import {
    checkoutCompleted,
    complete,
    freshContext,
    IDS,
    me,
    postWebhook,
    progress,
    testEmail,
} from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";
import { pay } from "./bill-helpers";
import { joinAs, joinCode, TEACH_ROUTES } from "./teach-helpers";

// Ids from .docs/e2e-surfaces.md, BILL-TEAMS. Built after launch. Teams is $12 a person a month
// billed yearly, and free for verified schools (.scratchpad/simple/more.js, initPricing).

surface("BILL-TEAMS", () => {
    test("BILL-TEAMS-01 buying Teams for 10 seats gives members Pro", async ({
        page,
        playwright,
    }) => {
        const teacher = await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.billing);
        await page.getByRole("button", { name: "Set up a class" }).click();
        await page.getByLabel("Seats").fill("10");
        await tid(page, BILLING.checkout).click();
        await pay(page);

        const event = checkoutCompleted(`evt_${teacher.id}_teams`, teacher);
        Object.assign(event.data.object["metadata"] as Record<string, string>, {
            cellwise_plan: "teams",
            cellwise_seats: "10",
        });
        expect((await postWebhook(page.request, event)).status()).toBe(200);
        await expect(tid(page, BILLING.status)).toContainText("Teams");
        await expect(tid(page, BILLING.status)).toContainText("10 seats");

        const code = await joinCode(page);
        const learner = await freshContext(playwright, test.info());
        await joinAs(learner, testEmail(test.info(), "learner"), "Sam Okafor", code);
        expect((await me(learner)).plan).toBe("pro");
        await learner.dispose();
    });

    test("BILL-TEAMS-02 a verified school gets Teams free", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.billing);
        await page.getByRole("button", { name: "Set up a class" }).click();
        await page.getByRole("button", { name: "Verify a school" }).click();
        await page
            .getByLabel("School email")
            .fill(`teacher.${test.info().project.name}@school.edu`);
        await page.getByRole("button", { name: "Send code" }).click();
        await page.getByLabel("Code").fill("000000");
        await page.getByRole("button", { name: "Verify" }).click();

        const status = tid(page, BILLING.status);
        await expect(status).toContainText("Teams");
        await expect(status).toContainText(/free for verified schools/i);
        await expect(page.getByRole("button", { name: "Pay" })).toHaveCount(0);
    });

    test("BILL-TEAMS-03 a removed member goes back to their own plan with badges kept", async ({
        page,
        playwright,
    }) => {
        await signIn(page, test.info(), { teams: { seats: 10 } });
        const code = await joinCode(page);
        const learner = await freshContext(playwright, test.info());
        await joinAs(learner, testEmail(test.info(), "learner"), "Sam Okafor", code);
        expect((await complete(learner, IDS.pro)).status()).toBe(201);

        await page.goto(TEACH_ROUTES.class);
        const row = tid(page, TEACH.learnerRow).filter({ hasText: "Sam Okafor" });
        await row.getByRole("button", { name: "Remove" }).click();
        await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
        await expect(row).toHaveCount(0);

        expect((await me(learner)).plan).toBe("free");
        expect(Object.keys((await progress(learner)).done)).toEqual([IDS.pro]);
        await learner.dispose();
    });
});
