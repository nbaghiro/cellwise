import { createHmac } from "node:crypto";
import { catalog } from "@cellwise/content";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { BillingStatus, canOpen, requirePlan } from "./billing";
import type { BillingAccount, BillingStore } from "./billing";
import { loadConfig } from "./config";
import { silent } from "./log";
import { STAND_IN_PAGES, standInStripe } from "./stripe";
import type { StripeEvent } from "./stripe";

const WEB = "http://localhost:8142";
const SECRET = "whsec_test";
const NOW = new Date("2026-11-20T12:00:00.000Z");
const days = (n: number, from = NOW) => new Date(from.getTime() + n * 86_400_000);
const s = (d: Date) => Math.floor(d.getTime() / 1000);

function memoryStore(): BillingStore & { rows: Map<string, BillingAccount> } {
    const rows = new Map<string, BillingAccount>();
    const row = (id: string) => {
        const r = rows.get(id);
        if (!r) throw new Error(`no user ${id}`);
        return r;
    };
    return {
        rows,
        get: (id) => Promise.resolve(rows.get(id) ?? null),
        startTrial(id, at) {
            const r = row(id);
            if (r.trialStartedAt) return Promise.resolve(false);
            r.trialStartedAt = at;
            return Promise.resolve(true);
        },
        setCustomer(id, customer) {
            row(id).stripeCustomerId = customer;
            return Promise.resolve();
        },
        setProUntil(id, proUntil) {
            row(id).proUntil = proUntil;
            return Promise.resolve();
        },
    };
}

function setup() {
    const store = memoryStore();
    store.rows.set("u1", {
        id: "u1",
        trialStartedAt: null,
        stripeCustomerId: null,
        proUntil: null,
    });
    const stripe = standInStripe({
        webhookSecret: SECRET,
        pagesOrigin: WEB,
        pagesPath: STAND_IN_PAGES,
        now: () => NOW,
    });
    let signedIn: string | null = "u1";
    const app = createApp({
        config: loadConfig({ WEB_URL: WEB, CELLWISE_STAND_INS: "1" }),
        log: silent,
        stripe,
        billingStore: store,
        session: () => Promise.resolve(signedIn ? { userId: signedIn, email: "a@b.test" } : null),
    });
    const at = (d: Date) => ({ "X-Cellwise-Test-Now": d.toISOString() });
    const post = (path: string, body?: unknown, when = NOW) =>
        app.request(`/api/v1/billing${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...at(when) },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
    const webhook = (event: StripeEvent, when = NOW, secret = SECRET) => {
        const body = JSON.stringify(event);
        const t = s(when);
        const v1 = createHmac("sha256", secret)
            .update(`${String(t)}.${body}`)
            .digest("hex");
        return app.request("/api/v1/billing/webhook", {
            method: "POST",
            headers: { "Stripe-Signature": `t=${String(t)},v1=${v1}`, ...at(when) },
            body,
        });
    };
    const plan = async (when = NOW) => {
        const res = await app.request("/api/v1/billing", { headers: at(when) });
        return BillingStatus.parse(await res.json()).plan;
    };
    return {
        app,
        store,
        stripe,
        post,
        webhook,
        plan,
        signOut: () => (signedIn = null),
        user: () => store.rows.get("u1"),
    };
}

const paid = (id: string, created = NOW): StripeEvent => ({
    id,
    type: "checkout.session.completed",
    created: s(created),
    data: {
        object: {
            id: `cs_${id}`,
            customer: "cus_u1",
            subscription: "sub_u1",
            client_reference_id: "u1",
            metadata: { cellwise_user: "u1", cellwise_interval: "year" },
        },
    },
});

const subEvent = (
    id: string,
    status: string,
    periodEnd: Date,
    created: Date,
    cancelAtPeriodEnd = false,
): StripeEvent => ({
    id,
    type: status === "canceled" ? "customer.subscription.deleted" : "customer.subscription.updated",
    created: s(created),
    data: {
        object: {
            id: "sub_u1",
            customer: "cus_u1",
            status,
            current_period_end: s(periodEnd),
            cancel_at_period_end: cancelAtPeriodEnd,
            metadata: { cellwise_user: "u1" },
        },
    },
});

describe("the webhook", () => {
    it("makes the plan Pro after a signed checkout.session.completed", async () => {
        const t = setup();
        expect((await t.webhook(paid("evt_1"))).status).toBe(200);
        expect(t.user()?.stripeCustomerId).toBe("cus_u1");
        expect(await t.plan()).toBe("pro");
    });

    it("answers 400 to a bad or missing signature and changes nothing", async () => {
        const t = setup();
        expect((await t.webhook(paid("evt_1"), NOW, "whsec_other")).status).toBe(400);
        const unsigned = await t.app.request("/api/v1/billing/webhook", {
            method: "POST",
            body: JSON.stringify(paid("evt_1")),
        });
        expect(unsigned.status).toBe(400);
        expect((await t.webhook(paid("evt_1"), days(1), SECRET)).status).toBe(200);
        expect(await t.plan()).toBe("pro");
    });

    it("refuses a signature older than the tolerance", async () => {
        const t = setup();
        const body = JSON.stringify(paid("evt_1"));
        const old = s(days(-1));
        const v1 = createHmac("sha256", SECRET)
            .update(`${String(old)}.${body}`)
            .digest("hex");
        const res = await t.app.request("/api/v1/billing/webhook", {
            method: "POST",
            headers: { "Stripe-Signature": `t=${String(old)},v1=${v1}` },
            body,
        });
        expect(res.status).toBe(400);
    });

    it("follows Stripe's state when an event is retried after a newer one", async () => {
        const t = setup();
        await t.webhook(paid("evt_paid"));
        const later = days(1);
        await t.webhook(subEvent("evt_end", "canceled", NOW, later), later);
        expect(await t.plan(later)).toBe("free");
        expect((await t.webhook(paid("evt_paid"), later)).status).toBe(200);
        expect(await t.plan(later)).toBe("free");
    });

    it("keeps Pro while past due and after a cancel, until the subscription ends", async () => {
        const t = setup();
        const periodEnd = days(30);
        await t.webhook(paid("evt_paid"));
        await t.webhook(subEvent("evt_due", "past_due", periodEnd, days(2)), days(2));
        expect(await t.plan(days(2))).toBe("pro");
        await t.webhook(subEvent("evt_cx", "active", periodEnd, days(5), true), days(5));
        expect(await t.plan(days(29.9))).toBe("pro");
        expect(t.user()?.proUntil?.toISOString()).toBe(new Date(s(periodEnd) * 1000).toISOString());
        const end = days(0.01, periodEnd);
        await t.webhook(subEvent("evt_end", "canceled", periodEnd, end), end);
        expect(await t.plan(end)).toBe("free");
    });

    it("acknowledges and ignores events for other products", async () => {
        const t = setup();
        const foreign: StripeEvent = {
            ...paid("evt_other"),
            data: { object: { customer: "cus_u1", subscription: "sub_x", metadata: { p: "1" } } },
        };
        const res = await t.webhook(foreign);
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ received: true, outcome: "ignored" });
        expect(await t.plan()).toBe("free");
        expect(t.user()?.stripeCustomerId).toBeNull();
    });

    it("lets the latest subscription state win when events arrive out of order", async () => {
        const t = setup();
        await t.webhook(paid("evt_paid"));
        const now = days(3);
        await t.webhook(subEvent("evt_end", "canceled", days(2), days(2)), now);
        await t.webhook(subEvent("evt_stale", "active", days(31), days(1)), now);
        expect(await t.plan(now)).toBe("free");
    });
});

describe("checkout, portal and trial", () => {
    it("starts Checkout with the yearly price and cellwise_ metadata, and needs a session", async () => {
        const t = setup();
        const res = await t.post("/checkout", { interval: "yearly" });
        expect(res.status).toBe(200);
        const { url } = (await res.json()) as { url: string };
        const [checkout] = t.stripe.recordFor({ user: "u1" }).checkouts;
        expect(checkout?.url).toBe(url);
        expect(checkout?.price).toEqual({ interval: "year", amount: 10_800, currency: "usd" });
        expect(Object.keys(checkout?.metadata ?? {}).every((k) => k.startsWith("cellwise_"))).toBe(
            true,
        );
        expect(checkout?.successUrl).toBe(`${WEB}/billing?checkout=success`);
        expect((await t.post("/checkout", { interval: "month" })).status).toBe(200);
        expect((await t.post("/checkout", { interval: "weekly" })).status).toBe(400);
        t.signOut();
        expect((await t.post("/checkout", { interval: "year" })).status).toBe(401);
    });

    it("serves the stand-in Checkout page, which returns to billing", async () => {
        const t = setup();
        const { url } = (await (await t.post("/checkout", { interval: "year" })).json()) as {
            url: string;
        };
        const path = new URL(url).pathname;
        const page = await t.app.request(path);
        expect(page.status).toBe(200);
        expect(await page.text()).toContain(">Pay</button>");
        const pay = await t.app.request(`${path}/pay`);
        expect(pay.status).toBe(303);
        expect(pay.headers.get("Location")).toBe(`${WEB}/billing?checkout=success`);
        const cancel = await t.app.request(`${path}/cancel`);
        expect(cancel.headers.get("Location")).toBe(`${WEB}/billing?checkout=cancelled`);
    });

    it("opens the portal only for an account with a customer", async () => {
        const t = setup();
        expect((await t.post("/portal")).status).toBe(409);
        await t.webhook(paid("evt_paid"));
        const res = await t.post("/portal");
        expect(res.status).toBe(200);
        const [portal] = t.stripe.recordFor({ customer: "cus_u1" }).portals;
        expect(portal?.returnUrl).toBe(`${WEB}/billing`);
        const back = await t.app.request(`${new URL(portal?.url ?? "").pathname}/return`);
        expect(back.headers.get("Location")).toBe(`${WEB}/billing`);
    });

    it("refuses Checkout for an account already on Pro", async () => {
        const t = setup();
        await t.webhook(paid("evt_paid"));
        expect((await t.post("/checkout", { interval: "year" })).status).toBe(409);
    });

    it("starts the trial once, from the request's time", async () => {
        const t = setup();
        const first = await t.post("/trial");
        expect(first.status).toBe(201);
        expect(await first.json()).toEqual({ trialEndsAt: days(14).toISOString() });
        expect(await t.plan(days(13))).toBe("trial");
        expect(await t.plan(days(14))).toBe("free");
        expect((await t.post("/trial")).status).toBe(409);
    });

    it("reports the subscription read from Stripe on the status", async () => {
        const t = setup();
        await t.webhook(paid("evt_paid"));
        await t.webhook(subEvent("evt_cx", "active", days(20), NOW, true));
        const res = await t.app.request("/api/v1/billing");
        const status = BillingStatus.parse(await res.json());
        expect(status).toMatchObject({
            plan: "pro",
            customer: true,
            trialAvailable: true,
            subscription: { status: "active", cancelAtPeriodEnd: true },
        });
    });
});

describe("the free tier", () => {
    const units = catalog().units;
    const starter = new Set(catalog().courses.find((c) => c.slug === "starter")?.units ?? []);

    it("opens the starter course and the first exercise of every unit", () => {
        for (const unit of units) {
            unit.exercises.forEach((e, i) => {
                const id = `${unit.slug}/${e.slug}`;
                const free = starter.has(unit.slug) || i === 0;
                expect(canOpen(id, "free"), id).toBe(free);
                expect(canOpen(id, "trial"), id).toBe(true);
                expect(canOpen(id, "pro"), id).toBe(true);
            });
        }
    });

    it("throws plan_required for a Pro exercise on Free", () => {
        expect(() => {
            requirePlan("formulas/lock-it-with-dollar", null, NOW);
        }).toThrow("plan_required");
        expect(() => {
            requirePlan(
                "formulas/lock-it-with-dollar",
                { proUntil: days(1), trialStartedAt: null },
                NOW,
            );
        }).not.toThrow();
    });
});
