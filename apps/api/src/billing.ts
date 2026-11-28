// Plans and billing: Stripe Checkout and the customer portal, the no-card 14-day trial, the
// webhook that keeps `pro_until` in step with Stripe, and the free tier's limits. The plan itself
// is never stored; it's worked out from `pro_until` and `trial_started_at` when it's read.
import { findExercise } from "@cellwise/content";
import { BillingInterval, planOf, trialEndsAt } from "@cellwise/contract";
import type { Plan, PlanFields } from "@cellwise/contract";
import type { Db } from "@cellwise/db";
import { users } from "@cellwise/db";
import { and, eq, isNull } from "drizzle-orm";
import type { Context } from "hono";
import { Hono } from "hono";
import { z } from "zod";
import { ApiFailure, readJson, sendFailure } from "./errors";
import {
    LIVE_STATUSES,
    META,
    STAND_IN_PAGES,
    WebhookError,
    idOf,
    isStandIn,
    metadataOf,
} from "./stripe";
import type { StandInStripe, StripeApi, StripeEvent } from "./stripe";

/** The account columns billing reads and writes. */
export interface BillingAccount extends PlanFields {
    id: string;
    trialStartedAt: Date | null;
    stripeCustomerId: string | null;
    proUntil: Date | null;
}

export interface BillingStore {
    get(id: string): Promise<BillingAccount | null>;
    /** Sets trial_started_at once. False when the account has already had its trial. */
    startTrial(id: string, at: Date): Promise<boolean>;
    setCustomer(id: string, customer: string): Promise<void>;
    setProUntil(id: string, proUntil: Date | null): Promise<void>;
}

export interface Session {
    userId: string;
    email: string | null;
}

export interface BillingDeps {
    /** Null when Stripe isn't configured: the routes that need it answer 501. */
    stripe: StripeApi | null;
    store: BillingStore;
    /** The signed-in account behind a request, or null. */
    session: (c: Context) => Promise<Session | null>;
    now: (c: Context) => Date;
    /** Checkout and the portal send people back here. */
    webOrigin: string;
}

export const TEST_NOW = "X-Cellwise-Test-Now";

/** The request's time: the test clock header with stand-ins on, otherwise the real time. */
export function clock(standIns: boolean): (c: Context) => Date {
    return (c) => {
        const header = standIns ? c.req.header(TEST_NOW) : undefined;
        const at = header ? new Date(header) : null;
        return at && !Number.isNaN(at.getTime()) ? at : new Date();
    };
}

export function drizzleBillingStore(db: Db): BillingStore {
    return {
        async get(id) {
            const [row] = await db
                .select({
                    id: users.id,
                    trialStartedAt: users.trialStartedAt,
                    stripeCustomerId: users.stripeCustomerId,
                    proUntil: users.proUntil,
                })
                .from(users)
                .where(eq(users.id, id));
            return row ?? null;
        },
        async startTrial(id, at) {
            const rows = await db
                .update(users)
                .set({ trialStartedAt: at })
                .where(and(eq(users.id, id), isNull(users.trialStartedAt)))
                .returning({ id: users.id });
            return rows.length > 0;
        },
        async setCustomer(id, customer) {
            await db.update(users).set({ stripeCustomerId: customer }).where(eq(users.id, id));
        },
        async setProUntil(id, proUntil) {
            await db.update(users).set({ proUntil }).where(eq(users.id, id));
        },
    };
}

// The free tier.

/** "free" or "pro" for a catalogue exercise, or null for an unknown id. */
export function accessOf(exerciseId: string): "free" | "pro" | null {
    return findExercise(exerciseId)?.exercise.access ?? null;
}

/** Free covers the starter course and the first exercise of every unit; Pro and trial open all. */
export function canOpen(exerciseId: string, plan: Plan): boolean {
    return plan !== "free" || accessOf(exerciseId) !== "pro";
}

/** Throws 403 `plan_required` when the account's plan doesn't include the exercise. */
export function requirePlan(
    exerciseId: string,
    account: PlanFields | null,
    now: Date = new Date(),
): void {
    if (!canOpen(exerciseId, planOf(account, now))) throw new ApiFailure(403, "plan_required");
}

// Reading the plan back from Stripe.

/**
 * Sets `pro_until` to the latest period end among the account's live Cellwise subscriptions,
 * read from Stripe, so a retried or late event can never undo a newer state.
 */
export async function syncFromStripe(
    stripe: StripeApi,
    store: BillingStore,
    userId: string,
    customer: string,
): Promise<Date | null> {
    const subs = await stripe.listSubscriptions(customer);
    const ends = subs
        .filter((s) => s.metadata[META.user] === userId && LIVE_STATUSES.has(s.status))
        .map((s) => s.currentPeriodEnd.getTime());
    const proUntil = ends.length > 0 ? new Date(Math.max(...ends)) : null;
    await store.setProUntil(userId, proUntil);
    return proUntil;
}

const HANDLED = new Set([
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "customer.subscription.paused",
    "customer.subscription.resumed",
    "invoice.paid",
    "invoice.payment_failed",
]);

export type WebhookOutcome = "synced" | "ignored";

/** Applies one verified event. Events without `cellwise_` metadata belong to other products. */
export async function handleEvent(
    stripe: StripeApi,
    store: BillingStore,
    event: StripeEvent,
): Promise<WebhookOutcome> {
    if (!HANDLED.has(event.type)) return "ignored";
    const object = event.data.object;
    const userId = metadataOf(object)[META.user] ?? null;
    const customer = idOf(object["customer"]);
    if (!userId || !customer) return "ignored";
    const account = await store.get(userId);
    if (!account) return "ignored";
    const completed = event.type === "checkout.session.completed";
    if (!account.stripeCustomerId || (completed && account.stripeCustomerId !== customer)) {
        await store.setCustomer(userId, customer);
    } else if (account.stripeCustomerId !== customer) {
        return "ignored";
    }
    await syncFromStripe(stripe, store, userId, customer);
    return "synced";
}

// What the billing page shows.

export const BillingStatus = z.object({
    plan: z.enum(["free", "trial", "pro"]),
    trialEndsAt: z.string().nullable(),
    /** True until the account has started its one trial. */
    trialAvailable: z.boolean(),
    proUntil: z.string().nullable(),
    /** A Stripe customer exists, so the portal can open. */
    customer: z.boolean(),
    /** The newest Cellwise subscription, read from Stripe when the page opens. */
    subscription: z
        .object({
            status: z.string(),
            periodEnd: z.string(),
            cancelAtPeriodEnd: z.boolean(),
        })
        .nullable(),
});
export type BillingStatus = z.infer<typeof BillingStatus>;

const CheckoutBody = z.object({
    interval: z.preprocess(
        (v) => (v === "monthly" ? "month" : v === "yearly" ? "year" : v),
        BillingInterval,
    ),
});

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export function billingRoutes(deps: BillingDeps) {
    const signedIn = async (c: Context) => {
        const session = await deps.session(c);
        if (!session) throw new ApiFailure(401, "unauthorized");
        const account = await deps.store.get(session.userId);
        if (!account) throw new ApiFailure(401, "unauthorized");
        return { session, account };
    };
    const needStripe = (): StripeApi => {
        if (!deps.stripe) throw new ApiFailure(501, "not_implemented");
        return deps.stripe;
    };
    const back = (query: string) => `${deps.webOrigin}/billing${query}`;

    return new Hono()
        .get("/", async (c) => {
            const { account } = await signedIn(c);
            const now = deps.now(c);
            let subscription: BillingStatus["subscription"] = null;
            if (deps.stripe && account.stripeCustomerId) {
                const subs = await deps.stripe.listSubscriptions(account.stripeCustomerId);
                const newest = subs
                    .filter((s) => s.metadata[META.user] === account.id)
                    .sort((a, b) => b.currentPeriodEnd.getTime() - a.currentPeriodEnd.getTime())
                    .at(0);
                subscription = newest
                    ? {
                          status: newest.status,
                          periodEnd: newest.currentPeriodEnd.toISOString(),
                          cancelAtPeriodEnd: newest.cancelAtPeriodEnd,
                      }
                    : null;
            }
            const body: BillingStatus = {
                plan: planOf(account, now),
                trialEndsAt: iso(trialEndsAt(account.trialStartedAt)),
                trialAvailable: account.trialStartedAt === null,
                proUntil: iso(account.proUntil),
                customer: account.stripeCustomerId !== null,
                subscription,
            };
            return c.json(body);
        })
        .post("/checkout", async (c) => {
            const { session, account } = await signedIn(c);
            const { interval } = await readJson(c, CheckoutBody);
            if (planOf(account, deps.now(c)) === "pro") throw new ApiFailure(409, "conflict");
            const { url } = await needStripe().createCheckout({
                userId: account.id,
                email: session.email,
                customer: account.stripeCustomerId,
                interval,
                successUrl: back("?checkout=success"),
                cancelUrl: back("?checkout=cancelled"),
            });
            return c.json({ url });
        })
        .post("/portal", async (c) => {
            const { account } = await signedIn(c);
            if (!account.stripeCustomerId) throw new ApiFailure(409, "conflict");
            const { url } = await needStripe().createPortal({
                customer: account.stripeCustomerId,
                returnUrl: back(""),
            });
            return c.json({ url });
        })
        .post("/trial", async (c) => {
            const { account } = await signedIn(c);
            const now = deps.now(c);
            if (planOf(account, now) === "pro") throw new ApiFailure(409, "conflict");
            if (!(await deps.store.startTrial(account.id, now))) {
                throw new ApiFailure(409, "conflict");
            }
            return c.json({ trialEndsAt: iso(trialEndsAt(now)) }, 201);
        })
        .post("/webhook", async (c) => {
            const stripe = needStripe();
            const body = await c.req.text();
            let event: StripeEvent;
            try {
                event = stripe.verify(body, c.req.header("Stripe-Signature"), deps.now(c));
            } catch (err) {
                if (err instanceof WebhookError) {
                    return sendFailure(c, new ApiFailure(400, "invalid"));
                }
                throw err;
            }
            if (isStandIn(stripe)) stripe.absorb(event);
            const outcome = await handleEvent(stripe, deps.store, event);
            return c.json({ received: true, outcome });
        });
}

// The stand-in's test routes and pages, mounted under /api/v1/test/stripe with stand-ins on.

const escape = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${String(ch.charCodeAt(0))};`);

function standInPage(title: string, lines: string[], buttons: [string, string][]): string {
    const forms = buttons
        .map(
            ([label, action]) =>
                `<form method="get" action="${escape(action)}"><button type="submit">${escape(label)}</button></form>`,
        )
        .join("");
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>${escape(title)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:420px;margin:48px auto;padding:0 16px;color:#1d2a24}
h1{font-size:22px}.row{display:flex;gap:8px;margin-top:20px}button{font:inherit;padding:9px 16px;border-radius:6px;border:1px solid #9aa9a1;background:#fff;cursor:pointer}
form:first-child button{background:#1f6b4a;color:#fff;border-color:#1f6b4a}</style></head>
<body><h1>${escape(title)}</h1>${lines.map((l) => `<p>${escape(l)}</p>`).join("")}
<div class="row">${forms}</div></body></html>`;
}

export function standInStripeRoutes(stripe: StandInStripe) {
    const pages = STAND_IN_PAGES.replace(/^\/api\/v1\/test\/stripe/, "");
    return new Hono()
        .get("/", (c) => {
            const user = c.req.query("user");
            const customer = c.req.query("customer");
            return c.json(
                stripe.recordFor({
                    ...(user ? { user } : {}),
                    ...(customer ? { customer } : {}),
                }),
            );
        })
        .get(`${pages}/checkout/:id`, (c) => {
            const id = c.req.param("id");
            const checkout = stripe.checkout(id);
            if (!checkout) throw new ApiFailure(404, "not_found");
            const dollars = (checkout.price.amount / 100).toFixed(2);
            const per = checkout.price.interval === "year" ? "a year" : "a month";
            const base = `${STAND_IN_PAGES}/checkout/${id}`;
            return c.html(
                standInPage(
                    "Cellwise Pro",
                    [`$${dollars} ${per}.`, "This is the Stripe stand-in used in tests."],
                    [
                        ["Pay", `${base}/pay`],
                        ["Cancel", `${base}/cancel`],
                    ],
                ),
            );
        })
        .get(`${pages}/checkout/:id/:action{pay|cancel}`, (c) => {
            const checkout = stripe.checkout(c.req.param("id"));
            if (!checkout) throw new ApiFailure(404, "not_found");
            const pay = c.req.param("action") === "pay";
            return c.redirect(pay ? checkout.successUrl : checkout.cancelUrl, 303);
        })
        .get(`${pages}/portal/:id`, (c) => {
            const id = c.req.param("id");
            if (!stripe.portal(id)) throw new ApiFailure(404, "not_found");
            const base = `${STAND_IN_PAGES}/portal/${id}`;
            const done = c.req.query("cancelled") === "1";
            return c.html(
                standInPage(
                    "Manage your Cellwise plan",
                    [
                        done
                            ? "Your plan is cancelled. Pro stays on until the end of the period."
                            : "This is the Stripe stand-in used in tests.",
                    ],
                    [
                        ["Return to Cellwise", `${base}/return`],
                        ["Cancel plan", `${base}/cancel`],
                    ],
                ),
            );
        })
        .get(`${pages}/portal/:id/:action{return|cancel}`, (c) => {
            const id = c.req.param("id");
            const portal = stripe.portal(id);
            if (!portal) throw new ApiFailure(404, "not_found");
            if (c.req.param("action") === "return") return c.redirect(portal.returnUrl, 303);
            stripe.cancelAtPeriodEnd(portal.customer);
            return c.redirect(`${STAND_IN_PAGES}/portal/${id}?cancelled=1`, 303);
        });
}
