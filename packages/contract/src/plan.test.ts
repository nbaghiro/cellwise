import { describe, expect, it } from "vitest";
import { planOf, trialDaysLeft, trialEndsAt } from "./plan";

const now = new Date("2026-11-20T12:00:00.000Z");
const daysFromNow = (days: number) => new Date(now.getTime() + days * 86_400_000);

describe("the plan", () => {
    it("is free with no account, no trial and no paid period", () => {
        expect(planOf(null, now)).toBe("free");
        expect(planOf({ proUntil: null, trialStartedAt: null }, now)).toBe("free");
    });

    it("is pro while the paid period is ahead, and free once it has passed", () => {
        expect(planOf({ proUntil: daysFromNow(3), trialStartedAt: null }, now)).toBe("pro");
        expect(planOf({ proUntil: daysFromNow(-1), trialStartedAt: null }, now)).toBe("free");
        expect(planOf({ proUntil: now, trialStartedAt: null }, now)).toBe("free");
    });

    it("is a trial for 14 days from its start, then free", () => {
        const fresh = { proUntil: null, trialStartedAt: daysFromNow(-13) };
        expect(planOf(fresh, now)).toBe("trial");
        expect(trialDaysLeft(fresh.trialStartedAt, now)).toBe(1);
        const over = { proUntil: null, trialStartedAt: daysFromNow(-14) };
        expect(planOf(over, now)).toBe("free");
        expect(trialDaysLeft(over.trialStartedAt, now)).toBe(0);
    });

    it("prefers pro over a running trial, and reads ISO strings", () => {
        const both = {
            proUntil: daysFromNow(30).toISOString(),
            trialStartedAt: daysFromNow(-1).toISOString(),
        };
        expect(planOf(both, now)).toBe("pro");
        expect(trialEndsAt(both.trialStartedAt)?.toISOString()).toBe(daysFromNow(13).toISOString());
        expect(trialEndsAt(null)).toBeNull();
        expect(trialDaysLeft(daysFromNow(0), now)).toBe(14);
    });
});
