import { API_ROUTES, expect, FIXED_NOW, surface, test } from "../../src/support";
import type { APIRequestContext } from "@playwright/test";
import {
    catalog,
    complete,
    daysAfter,
    freshContext,
    IDS,
    me,
    outbox,
    signInAs,
    TEST_HEADERS,
    TEST_ROUTES,
    testEmail,
} from "./api-stand-ins";

// Ids from .docs/e2e-surfaces.md, ACCT-WEEKLY. The fixed clock is Friday 20 November 2026, so the
// job runs on Sunday 22 November.

const sunday = daysAfter(FIXED_NOW, 2);

async function runWeekly(request: APIRequestContext, at: Date = sunday) {
    const res = await request.post(TEST_ROUTES.weekly, {
        headers: { [TEST_HEADERS.now]: at.toISOString() },
    });
    expect(res.status()).toBe(200);
}

async function titleOf(request: APIRequestContext, id: string) {
    const cat = await catalog(request);
    return cat.units.flatMap((u) => u.exercises).find((e) => e.id === id)?.title ?? id;
}

surface("ACCT-WEEKLY", () => {
    test("ACCT-WEEKLY-01 the job sends one Sunday email listing the week's badges", async ({
        request,
    }) => {
        const email = testEmail(test.info());
        await signInAs(request, email);
        await request.patch(API_ROUTES.me, { data: { weekly: true } });
        expect((await complete(request, IDS.starterExercise)).status()).toBe(201);
        expect(
            (await complete(request, IDS.firstOfUnit, { at: daysAfter(FIXED_NOW, 1) })).status(),
        ).toBe(201);

        await runWeekly(request);
        // A second run the same day doesn't send it again.
        await runWeekly(request);

        const mail = await outbox(request, email);
        expect(mail).toHaveLength(1);
        const [sent] = mail;
        expect(new Date(sent?.sentAt ?? "").getUTCDay(), "sent on a Sunday").toBe(0);
        for (const id of [IDS.starterExercise, IDS.firstOfUnit]) {
            expect(sent?.text).toContain(await titleOf(request, id));
        }
        expect(sent?.text, "no em dashes in the copy").not.toMatch(/\u2014/);
    });

    test("ACCT-WEEKLY-02 with the weekly email off, nothing is sent", async ({ request }) => {
        const email = testEmail(test.info());
        await signInAs(request, email);
        await request.patch(API_ROUTES.me, { data: { weekly: false } });
        expect((await complete(request, IDS.starterExercise)).status()).toBe(201);
        await runWeekly(request);
        expect(await outbox(request, email)).toEqual([]);
    });

    test("ACCT-WEEKLY-03 the unsubscribe link turns the setting off without signing in", async ({
        request,
        playwright,
    }) => {
        const email = testEmail(test.info());
        await signInAs(request, email);
        await request.patch(API_ROUTES.me, { data: { weekly: true } });
        expect((await complete(request, IDS.starterExercise)).status()).toBe(201);
        await runWeekly(request);

        const [sent] = await outbox(request, email);
        const link = sent?.links.find((href) => /unsubscribe/i.test(href));
        expect(link, "the email has an unsubscribe link").toBeDefined();

        const visitor = await freshContext(playwright, test.info());
        const res = await visitor.post(link ?? "");
        expect(res.status()).toBe(200);
        await visitor.dispose();
        expect((await me(request)).weekly).toBe(false);
    });
});
