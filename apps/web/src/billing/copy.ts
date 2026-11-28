// Billing copy, kept apart from the components so the wording can be tested. Prices and features
// follow the plans on the marketing site.
import type { Plan } from "@cellwise/contract";

export type Interval = "monthly" | "yearly";

export const PRICES: Record<Interval, { amount: string; per: string }> = {
    yearly: { amount: "$9", per: "per month, billed yearly" },
    monthly: { amount: "$12", per: "per month" },
};

export const PRO_LINE = "Every exercise in every unit and course.";

export const PRO_FEATURES = [
    "All units and courses",
    "Every exercise format, including cases",
    "Your full badge collection on your profile",
    "Mac and Windows shortcuts",
] as const;

export const TRIAL_CTA = "Try Pro free for 14 days";

export const daysLeft = (n: number): string => (n === 1 ? "1 day left" : `${String(n)} days left`);

/** "10 December 2026". */
export const billingDate = (iso: string): string =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export interface PlanFacts {
    plan: Plan;
    trialDaysLeft: number;
    trialEndsAt: string | null;
    proUntil: string | null;
    subscription: { status: string; periodEnd: string; cancelAtPeriodEnd: boolean } | null;
}

type Sub = NonNullable<PlanFacts["subscription"]>;

const renews = (sub: Sub): boolean =>
    (sub.status === "active" || sub.status === "trialing") && !sub.cancelAtPeriodEnd;

/** The sentence at the top of the billing page. */
export function planSentence(f: PlanFacts): string {
    if (f.plan === "free") {
        return "You're on Free: the Excel starter course and the first exercise of every unit.";
    }
    if (f.plan === "trial") {
        const ends = f.trialEndsAt ? ` It ends on ${billingDate(f.trialEndsAt)}.` : "";
        return `You're on a Pro trial with ${daysLeft(f.trialDaysLeft)}.${ends}`;
    }
    const sub = f.subscription;
    if (sub?.status === "past_due") {
        return "You're on Pro. Your last payment didn't go through, so please check your card in Manage billing.";
    }
    if (sub && renews(sub)) return `You're on Pro. It renews on ${billingDate(sub.periodEnd)}.`;
    const until = f.proUntil ?? sub?.periodEnd;
    return until ? `You're on Pro until ${billingDate(until)}.` : "You're on Pro.";
}

/** The short form on the settings plan row. */
export function planRow(f: PlanFacts): string {
    if (f.plan === "free") return "Free";
    if (f.plan === "trial") return `Pro trial, ${daysLeft(f.trialDaysLeft)}`;
    const sub = f.subscription;
    if (sub && renews(sub)) return `Pro, renews on ${billingDate(sub.periodEnd)}`;
    const until = f.proUntil ?? sub?.periodEnd;
    return until ? `Pro until ${billingDate(until)}` : "Pro";
}

export const chipLabel = (plan: Plan): string =>
    plan === "pro" ? "Pro" : plan === "trial" ? "Pro trial" : "Free";
