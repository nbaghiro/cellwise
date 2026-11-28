// Billing state in the app: the status the billing page reads from the API, the upgrade dialog,
// and the actions that leave for Stripe. Signed out, Upgrade and Try Pro go to sign-in first and
// remember what was asked, so the sign-in screen can carry on with resumeBillingIntent().
import { createEffect, createRoot, createSignal } from "solid-js";
import { sessionKnown } from "../account/session";
import { api, isApiError, request } from "../lib/api";
import { account, plan, setAccount, signedIn, trialDaysLeft } from "../state";
import type { Interval, PlanFacts } from "./copy";

export interface BillingStatus {
    plan: "free" | "trial" | "pro";
    trialEndsAt: string | null;
    trialAvailable: boolean;
    proUntil: string | null;
    customer: boolean;
    subscription: PlanFacts["subscription"];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);
const isStringOrNull = (v: unknown): v is string | null => v === null || typeof v === "string";

const UrlSchema = {
    parse(value: unknown): { url: string } {
        if (isRecord(value) && typeof value["url"] === "string") return { url: value["url"] };
        throw new TypeError("Expected { url }");
    },
};

/** Checks GET /billing against the API's BillingStatus. */
export const BillingStatusSchema = {
    parse(value: unknown): BillingStatus {
        if (!isRecord(value)) throw new TypeError("Expected a billing status");
        const { plan: p, trialEndsAt, trialAvailable, proUntil, customer, subscription } = value;
        const sub = subscription;
        const subOk =
            sub === null ||
            (isRecord(sub) &&
                typeof sub["status"] === "string" &&
                typeof sub["periodEnd"] === "string" &&
                typeof sub["cancelAtPeriodEnd"] === "boolean");
        if (
            (p !== "free" && p !== "trial" && p !== "pro") ||
            !isStringOrNull(trialEndsAt) ||
            typeof trialAvailable !== "boolean" ||
            !isStringOrNull(proUntil) ||
            typeof customer !== "boolean" ||
            !subOk
        ) {
            throw new TypeError("Expected a billing status");
        }
        return {
            plan: p,
            trialEndsAt,
            trialAvailable,
            proUntil,
            customer,
            subscription: sub as BillingStatus["subscription"],
        };
    },
};

const [status, setStatus] = createSignal<BillingStatus | null>(null);
const [dialogOpen, setDialogOpen] = createSignal(false);
const [busy, setBusy] = createSignal<"checkout" | "trial" | "portal" | null>(null);
const [problem, setProblem] = createSignal<string | null>(null);

export { busy, dialogOpen, problem, status };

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

/** Signed out, or never trialled: the dialog offers the trial. */
export const trialOffered = (): boolean => {
    const user = account();
    return user === null || (user.trialEndsAt === null && plan() !== "pro");
};

/** Manage billing shows only once there's a Stripe customer to open the portal for. */
export const canManageBilling = (): boolean => status()?.customer === true;

export async function refreshBilling(): Promise<void> {
    if (!signedIn()) {
        setStatus(null);
        return;
    }
    try {
        setStatus(await request("/billing", { schema: BillingStatusSchema }));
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

// Carrying on after sign-in.

const INTENT_KEY = "cellwise.billing.intent";

export type Intent = { kind: "checkout"; interval: Interval } | { kind: "trial" };

function saveIntent(intent: Intent): void {
    try {
        sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent));
    } catch {
        // Without storage the person signs in and chooses again.
    }
}

function takeIntent(): Intent | null {
    try {
        const raw = sessionStorage.getItem(INTENT_KEY);
        sessionStorage.removeItem(INTENT_KEY);
        if (!raw) return null;
        const value: unknown = JSON.parse(raw);
        if (!isRecord(value)) return null;
        if (value["kind"] === "trial") return { kind: "trial" };
        const interval = value["interval"];
        if (value["kind"] === "checkout" && (interval === "monthly" || interval === "yearly")) {
            return { kind: "checkout", interval };
        }
    } catch {
        // Unreadable storage means there's nothing to carry on with.
    }
    return null;
}

export const SIGN_IN_PATH = "/sign-in";

function toSignIn(intent: Intent): void {
    saveIntent(intent);
    closeUpgrade();
    location.assign(`${SIGN_IN_PATH}?next=${encodeURIComponent("/billing")}`);
}

/**
 * Called by the sign-in screen once the account is set. Returns true when it took over: it is
 * leaving for Checkout, or it started the trial and opened the billing page.
 */
export function resumeBillingIntent(): boolean {
    const intent = takeIntent();
    if (!intent || !signedIn()) return false;
    carryOut(intent).catch(() => undefined);
    return true;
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
 * ?start=checkout&interval=monthly. Signed out, it goes to sign-in and carries on afterwards.
 */
export async function startFromLink(intent: Intent): Promise<void> {
    await sessionSettled();
    if (!account()) {
        toSignIn(intent);
        return;
    }
    await carryOut(intent);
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
    if (!signedIn()) {
        toSignIn({ kind: "checkout", interval });
        return;
    }
    setBusy("checkout");
    setProblem(null);
    try {
        const { url } = await request("/billing/checkout", {
            method: "POST",
            body: { interval },
            schema: UrlSchema,
        });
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
    if (!signedIn()) {
        toSignIn({ kind: "trial" });
        return false;
    }
    setBusy("trial");
    setProblem(null);
    try {
        await api.billing.startTrial();
        await refreshAccount();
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
