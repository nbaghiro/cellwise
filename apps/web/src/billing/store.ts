// Billing state in the app: the status the billing page reads from the API, the upgrade dialog,
// and the actions that leave for Stripe. A plan button on the site reaches the billing page through
// sign-up, as /billing?start=trial or ?start=checkout&interval=, and carries on from there.
import { BillingRedirect, BillingStatus } from "@cellwise/contract";
import { createEffect, createRoot, createSignal } from "solid-js";
import { sessionKnown } from "../account/session";
import { track } from "../lib/analytics";
import { api, isApiError, request } from "../lib/api";
import { account, plan, setAccount, signedIn, trialDaysLeft } from "../state";
import type { Interval, PlanFacts } from "./copy";

const [status, setStatus] = createSignal<BillingStatus | null>(null);
const [dialogOpen, setDialogOpen] = createSignal(false);
const [busy, setBusy] = createSignal<"checkout" | "trial" | "portal" | null>(null);
const [problem, setProblem] = createSignal<string | null>(null);

export { busy, dialogOpen, problem, status };

/** What a plan button on the site asked for. */
export type Intent = { kind: "checkout"; interval: Interval } | { kind: "trial" };

/** Plan facts for the copy, from the account and, once loaded, the billing status. */
export function planFacts(): PlanFacts {
    const user = account();
    return {
        plan: plan(),
        trialDaysLeft: trialDaysLeft(),
        trialEndsAt: user?.trialEndsAt ?? null,
        proUntil: user?.proUntil ?? null,
        subscription: status()?.subscription ?? null,
    };
}

/** Never trialled: the dialog offers the trial. */
export const trialOffered = (): boolean => {
    const user = account();
    return user !== null && user.trialEndsAt === null && plan() !== "pro";
};

/** Manage billing shows only once there's a Stripe customer to open the portal for. */
export const canManageBilling = (): boolean => status()?.customer === true;

export async function refreshBilling(): Promise<void> {
    if (!signedIn()) {
        setStatus(null);
        return;
    }
    try {
        setStatus(await request("/billing", { schema: BillingStatus }));
    } catch {
        // The page keeps what it showed; the account's own dates still give the plan.
    }
}

/** Reads the account again, after the trial starts or while a payment confirms. */
export async function refreshAccount(): Promise<void> {
    if (!signedIn()) return;
    try {
        setAccount(await api.me.get());
    } catch {
        // A failed read leaves the account as it was; the next poll tries again.
    }
}

export function openUpgrade(): void {
    setProblem(null);
    setDialogOpen(true);
    if (signedIn()) refreshBilling().catch(() => undefined);
}

export function closeUpgrade(): void {
    setDialogOpen(false);
}

/** Where a started trial lands, so the billing page can say it has started. */
export const TRIAL_STARTED = "/billing?trial=started";

async function carryOut(intent: Intent): Promise<void> {
    if (intent.kind === "checkout") {
        await startCheckout(intent.interval);
        return;
    }
    if (!trialOffered()) {
        openUpgrade();
        return;
    }
    if (await startTrial()) location.assign(TRIAL_STARTED);
}

/**
 * The billing page opened from a plan button on the site, with ?start=trial or
 * ?start=checkout&interval=monthly. The gate has already made sure someone is signed in.
 */
export async function startFromLink(intent: Intent): Promise<void> {
    await sessionSettled();
    if (account()) await carryOut(intent);
}

/** Resolves once the app knows whether someone is signed in. */
function sessionSettled(): Promise<void> {
    return new Promise((resolve) => {
        createRoot((dispose) => {
            createEffect(() => {
                if (!sessionKnown()) return;
                dispose();
                resolve();
            });
        });
    });
}

/** Reads ?start= and ?interval= from a billing link. */
export function intentFromQuery(start: unknown, interval: unknown): Intent | null {
    if (start === "trial") return { kind: "trial" };
    if (start !== "checkout") return null;
    return { kind: "checkout", interval: interval === "monthly" ? "monthly" : "yearly" };
}

// The actions.

const failure = (e: unknown, conflict: string, fallback: string): string =>
    isApiError(e) && e.status === 409 ? conflict : fallback;

export async function startCheckout(interval: Interval): Promise<void> {
    setBusy("checkout");
    setProblem(null);
    try {
        const { url } = await request("/billing/checkout", {
            method: "POST",
            body: { interval },
            schema: BillingRedirect,
        });
        track("checkout_started");
        location.assign(url);
    } catch (e) {
        setProblem(
            failure(
                e,
                "You're already on Pro, so there's nothing to buy.",
                "Checkout couldn't open. Please try again in a moment.",
            ),
        );
        setBusy(null);
    }
}

/** Starts the trial; true once it's running. */
export async function startTrial(): Promise<boolean> {
    setBusy("trial");
    setProblem(null);
    try {
        await api.billing.startTrial();
        await refreshAccount();
        track("trial_started");
        closeUpgrade();
        refreshBilling().catch(() => undefined);
        return true;
    } catch (e) {
        setProblem(
            failure(
                e,
                "This account has already used its trial.",
                "The trial couldn't start. Please try again in a moment.",
            ),
        );
        refreshAccount().catch(() => undefined);
        return false;
    } finally {
        setBusy(null);
    }
}

export async function openPortal(): Promise<void> {
    setBusy("portal");
    setProblem(null);
    try {
        const { url } = await api.billing.portal();
        location.assign(url);
    } catch (e) {
        setProblem(
            failure(
                e,
                "There's no billing account yet. It's made when you first upgrade.",
                "Billing couldn't open. Please try again in a moment.",
            ),
        );
        setBusy(null);
    }
}

/**
 * After Checkout, the plan changes when Stripe's webhook arrives. Reads the account until it's
 * Pro or two minutes pass, and returns a function that stops early.
 */
export function watchForPro(intervalMs = 1500, limitMs = 120_000): () => void {
    const started = Date.now();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
        if (stopped) return;
        await refreshAccount();
        if (plan() === "pro") {
            await refreshBilling();
            return;
        }
        if (Date.now() - started < limitMs) {
            timer = setTimeout(() => {
                tick().catch(() => undefined);
            }, intervalMs);
        }
    };
    tick().catch(() => undefined);
    return () => {
        stopped = true;
        clearTimeout(timer);
    };
}
