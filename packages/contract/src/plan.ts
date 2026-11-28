import type { Plan } from "./domain";

export const TRIAL_DAYS = 14;

const DAY_MS = 86_400_000;

type When = Date | string | null | undefined;

const toDate = (value: When): Date | null => (value == null ? null : new Date(value));

export interface PlanFields {
    proUntil: When;
    trialStartedAt: When;
}

/** When a trial started at `trialStartedAt` ends, or null if there never was one. */
export function trialEndsAt(trialStartedAt: When): Date | null {
    const start = toDate(trialStartedAt);
    return start ? new Date(start.getTime() + TRIAL_DAYS * DAY_MS) : null;
}

/** Pro while `proUntil` is ahead, trial for 14 days from its start, otherwise free. */
export function planOf(account: PlanFields | null, now: Date = new Date()): Plan {
    if (!account) return "free";
    const proUntil = toDate(account.proUntil);
    if (proUntil && proUntil > now) return "pro";
    const trialEnd = trialEndsAt(account.trialStartedAt);
    if (trialEnd && trialEnd > now) return "trial";
    return "free";
}

/** Whole days left in the trial, counting a part day as one; 0 when there's no trial running. */
export function trialDaysLeft(trialStartedAt: When, now: Date = new Date()): number {
    const end = trialEndsAt(trialStartedAt);
    if (!end || end <= now) return 0;
    return Math.ceil((end.getTime() - now.getTime()) / DAY_MS);
}
