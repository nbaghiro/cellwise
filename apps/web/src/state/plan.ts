// The plan, worked out on read from the account: Pro while the paid period is ahead, a trial for
// 14 days, otherwise free. Signed out is free. The gate is on (main.tsx turns it on): on Free, Pro
// exercises show locked in lists and open read-only from the API's preview.
import type { Plan, User } from "@cellwise/contract";
import { createSignal } from "solid-js";

const DAY_MS = 86_400_000;

const [account, setAccountSignal] = createSignal<User | null>(null);
const [gate, setGate] = createSignal(false);
const [planUnknown, setPlanUnknownSignal] = createSignal(false);

/** The signed-in account, or null signed out. */
export { account };

/** Set by the accounts code on sign-in, sign-out and after any change to the account. */
export function setAccount(user: User | null): void {
    setAccountSignal(user);
}

/** Turns plan limits on in the app. */
export function setPlanGate(on: boolean): void {
    setGate(on);
}

/**
 * Set while a session has expired and the learner hasn't signed in again. The plan isn't known
 * then, so Pro exercises don't show locked; opening one asks the API, which answers with the
 * read-only preview unless the plan opens it.
 */
export function setPlanUnknown(on: boolean): void {
    setPlanUnknownSignal(on);
}

export const signedIn = (): boolean => account() !== null;

const ahead = (iso: string | null, now: number) => iso !== null && Date.parse(iso) > now;

/** free, trial or pro, from the account's dates at this moment. */
export function plan(now: number = Date.now()): Plan {
    const user = account();
    if (!user) return "free";
    if (ahead(user.proUntil, now)) return "pro";
    if (ahead(user.trialEndsAt, now)) return "trial";
    return "free";
}

/** Whole days left in a running trial, rounded up; 0 when there's no trial running. */
export function trialDaysLeft(now: number = Date.now()): number {
    const end = account()?.trialEndsAt;
    if (!end || plan(now) !== "trial") return 0;
    return Math.max(0, Math.ceil((Date.parse(end) - now) / DAY_MS));
}

/** Whether an exercise with this access is closed to the learner's plan right now. */
export function isLocked(access: "free" | "pro"): boolean {
    return gate() && access === "pro" && !planUnknown() && plan() === "free";
}
