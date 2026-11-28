import { BillingStatus as BillingStatusSchema } from "@cellwise/contract";
import { describe, expect, it } from "vitest";
import { billingDate, chipLabel, daysLeft, planRow, planSentence } from "./copy";
import type { PlanFacts } from "./copy";

const base: PlanFacts = {
    plan: "free",
    trialDaysLeft: 0,
    trialEndsAt: null,
    proUntil: null,
    subscription: null,
};
const end = "2026-12-10T10:00:00.000Z";

describe("billing copy", () => {
    it("counts days left in the singular and plural", () => {
        expect(daysLeft(1)).toBe("1 day left");
        expect(daysLeft(14)).toBe("14 days left");
    });

    it("writes dates as day, month and year", () => {
        expect(billingDate(end)).toBe("10 December 2026");
    });

    it("describes Free, a trial and Pro", () => {
        expect(planSentence(base)).toMatch(/^You're on Free/);
        expect(planRow(base)).toBe("Free");
        const trial = { ...base, plan: "trial" as const, trialDaysLeft: 14, trialEndsAt: end };
        expect(planSentence(trial)).toBe(
            "You're on a Pro trial with 14 days left. It ends on 10 December 2026.",
        );
        expect(planRow(trial)).toBe("Pro trial, 14 days left");
        expect(chipLabel("trial")).toBe("Pro trial");
    });

    it("says when Pro renews, and when a cancelled plan ends", () => {
        const pro = { ...base, plan: "pro" as const, proUntil: end };
        const renewing = {
            ...pro,
            subscription: { status: "active", periodEnd: end, cancelAtPeriodEnd: false },
        };
        expect(planSentence(renewing)).toBe("You're on Pro. It renews on 10 December 2026.");
        const cancelling = {
            ...pro,
            subscription: { status: "active", periodEnd: end, cancelAtPeriodEnd: true },
        };
        expect(planSentence(cancelling)).toBe("You're on Pro until 10 December 2026.");
        expect(planRow(cancelling)).toBe("Pro until 10 December 2026");
        expect(planRow(pro)).toBe("Pro until 10 December 2026");
        const due = {
            ...pro,
            subscription: { status: "past_due", periodEnd: end, cancelAtPeriodEnd: false },
        };
        expect(planSentence(due)).toMatch(/didn't go through/);
    });

    it("has no em dashes", () => {
        const all = [planSentence(base), planSentence({ ...base, plan: "pro" })].join(" ");
        expect(all).not.toContain("—");
    });
});

describe("the billing status", () => {
    it("parses the API's answer and refuses anything else", () => {
        const body = {
            plan: "pro",
            trialEndsAt: null,
            trialAvailable: true,
            proUntil: end,
            customer: true,
            subscription: { status: "active", periodEnd: end, cancelAtPeriodEnd: false },
        };
        expect(BillingStatusSchema.parse(body)).toEqual(body);
        expect(() => BillingStatusSchema.parse({ ...body, plan: "gold" })).toThrow();
        expect(() => BillingStatusSchema.parse({ ...body, subscription: { status: 1 } })).toThrow();
    });
});
