// Stripe, through GalleoApp, Inc.'s account, which other products share. Everything Cellwise
// creates carries `cellwise_` metadata and uses the prices looked up by the `cellwise_` keys, so
// events for other products can be recognised and ignored. The REST client talks to the Stripe API
// with fetch; the stand-in keeps the same objects in memory for tests and CI.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { BillingInterval } from "@cellwise/contract";
import { z } from "zod";

/** Metadata keys Cellwise writes on sessions and subscriptions. */
export const META = { user: "cellwise_user", interval: "cellwise_interval" } as const;

/** Lookup keys of the two Pro prices in the shared Stripe account. */
export const PRICE_KEYS: Record<BillingInterval, string> = {
    month: "cellwise_pro_monthly",
    year: "cellwise_pro_yearly",
};

/** Pro in US cents: $12 a month, or $9 a month billed yearly. */
export const PRICES: Record<BillingInterval, number> = { month: 1200, year: 10_800 };

/** How old a signed webhook may be, as Stripe's own libraries allow. */
export const SIGNATURE_TOLERANCE_S = 300;

export interface StripeEvent {
    id: string;
    type: string;
    created: number;
    data: { object: Record<string, unknown> };
}

export interface Subscription {
    id: string;
    customer: string;
    status: string;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd: boolean;
    metadata: Record<string, string>;
}

export interface CheckoutInput {
    userId: string;
    email: string | null;
    customer: string | null;
    interval: BillingInterval;
    successUrl: string;
    cancelUrl: string;
}

export interface StripeApi {
    createCheckout(input: CheckoutInput): Promise<{ id: string; url: string }>;
    createPortal(input: { customer: string; returnUrl: string }): Promise<{ url: string }>;
    /** Every subscription the customer has, in any state. */
    listSubscriptions(customer: string): Promise<Subscription[]>;
    /** Cancels the customer's live subscriptions now, as when the account is deleted. */
    cancelSubscriptions(customer: string): Promise<void>;
    /** Checks the Stripe-Signature header and parses the event. Throws WebhookError. */
    verify(body: string, signature: string | undefined, now: Date): StripeEvent;
}

export class WebhookError extends Error {
    override name = "WebhookError";
}

export class StripeConfigError extends Error {
    override name = "StripeConfigError";
}

export class StripeRequestError extends Error {
    override name = "StripeRequestError";
}

const EventSchema = z.object({
    id: z.string().min(1),
    type: z.string().min(1),
    created: z.number(),
    data: z.object({ object: z.record(z.string(), z.unknown()) }),
});

/** Verifies a body against the Stripe-Signature header, as Stripe's libraries do. */
export function verifyEvent(
    body: string,
    header: string | undefined,
    secret: string,
    now: Date,
): StripeEvent {
    if (!header) throw new WebhookError("No signature.");
    const parts = header.split(",").map((p) => p.trim().split("="));
    const t = Number(parts.find(([k]) => k === "t")?.[1]);
    const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
    if (!Number.isFinite(t) || signatures.length === 0) {
        throw new WebhookError("Malformed signature.");
    }
    const expected = Buffer.from(
        createHmac("sha256", secret)
            .update(`${String(t)}.${body}`)
            .digest("hex"),
    );
    const match = signatures.some((s) => {
        const given = Buffer.from(s);
        return given.length === expected.length && timingSafeEqual(given, expected);
    });
    if (!match) throw new WebhookError("Signature doesn't match.");
    if (Math.abs(now.getTime() / 1000 - t) > SIGNATURE_TOLERANCE_S) {
        throw new WebhookError("Signature is too old.");
    }
    let json: unknown;
    try {
        json = JSON.parse(body);
    } catch {
        throw new WebhookError("Body is not JSON.");
    }
    const parsed = EventSchema.safeParse(json);
    if (!parsed.success) throw new WebhookError("Body is not a Stripe event.");
    return parsed.data;
}

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

const record = (v: unknown): Record<string, unknown> =>
    v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const strings = (v: unknown): Record<string, string> =>
    Object.fromEntries(
        Object.entries(record(v)).flatMap(([k, x]) => (typeof x === "string" ? [[k, x]] : [])),
    );

/** The id of an expandable field, whether Stripe sent the id or the object. */
export const idOf = (v: unknown): string | null => str(v) ?? str(record(v)["id"]);

/** Cellwise metadata on an event's object, wherever that object type keeps it. */
export function metadataOf(object: Record<string, unknown>): Record<string, string> {
    const parent = record(object["parent"]);
    const sources = [
        object["metadata"],
        record(object["subscription_details"])["metadata"],
        record(parent["subscription_details"])["metadata"],
    ];
    for (const source of sources) {
        const meta = strings(source);
        if (Object.keys(meta).some((k) => k.startsWith("cellwise_"))) return meta;
    }
    return {};
}

/** Reads a Stripe subscription object. The period end moved onto items in newer API versions. */
export function toSubscription(object: Record<string, unknown>): Subscription | null {
    const id = str(object["id"]);
    const customer = idOf(object["customer"]);
    const items = record(object["items"])["data"];
    const firstItem = Array.isArray(items) ? record(items[0]) : {};
    const end = object["current_period_end"] ?? firstItem["current_period_end"];
    if (!id || !customer || typeof end !== "number") return null;
    return {
        id,
        customer,
        status: str(object["status"]) ?? "incomplete",
        currentPeriodEnd: new Date(end * 1000),
        cancelAtPeriodEnd: object["cancel_at_period_end"] === true,
        metadata: strings(object["metadata"]),
    };
}

// The REST client.

export interface RestOptions {
    secretKey: string;
    webhookSecret: string;
    fetch?: typeof fetch;
    apiBase?: string;
}

type Form = Record<string, string | number | boolean | null | undefined>;

export function restStripe(options: RestOptions): StripeApi {
    const doFetch = options.fetch ?? fetch;
    const base = options.apiBase ?? "https://api.stripe.com";
    const priceIds = new Map<BillingInterval, string>();

    async function call(method: "GET" | "POST" | "DELETE", path: string, form: Form = {}) {
        const body = new URLSearchParams();
        for (const [k, v] of Object.entries(form)) {
            if (v !== null && v !== undefined) body.append(k, String(v));
        }
        const query = method === "GET" && body.size > 0 ? `?${body.toString()}` : "";
        const init: RequestInit = {
            method,
            headers: {
                Authorization: `Bearer ${options.secretKey}`,
                "Content-Type": "application/x-www-form-urlencoded",
            },
        };
        if (method !== "GET") init.body = body;
        const res = await doFetch(`${base}${path}${query}`, init);
        const json = record(await res.json());
        if (!res.ok) {
            const message = str(record(json["error"])["message"]) ?? `Stripe ${String(res.status)}`;
            throw new StripeRequestError(message);
        }
        return json;
    }

    async function priceId(interval: BillingInterval): Promise<string> {
        const known = priceIds.get(interval);
        if (known) return known;
        const json = await call("GET", "/v1/prices", {
            "lookup_keys[]": PRICE_KEYS[interval],
            active: true,
        });
        const data = json["data"];
        const id = Array.isArray(data) ? idOf(data[0]) : null;
        if (!id) throw new StripeRequestError(`No price for ${PRICE_KEYS[interval]}.`);
        priceIds.set(interval, id);
        return id;
    }

    return {
        async createCheckout(input) {
            const json = await call("POST", "/v1/checkout/sessions", {
                mode: "subscription",
                "line_items[0][price]": await priceId(input.interval),
                "line_items[0][quantity]": 1,
                client_reference_id: input.userId,
                customer: input.customer,
                customer_email: input.customer ? null : input.email,
                [`metadata[${META.user}]`]: input.userId,
                [`metadata[${META.interval}]`]: input.interval,
                [`subscription_data[metadata][${META.user}]`]: input.userId,
                success_url: input.successUrl,
                cancel_url: input.cancelUrl,
            });
            const id = str(json["id"]);
            const url = str(json["url"]);
            if (!id || !url) throw new StripeRequestError("Checkout came back without a URL.");
            return { id, url };
        },
        async createPortal(input) {
            const json = await call("POST", "/v1/billing_portal/sessions", {
                customer: input.customer,
                return_url: input.returnUrl,
            });
            const url = str(json["url"]);
            if (!url) throw new StripeRequestError("The portal came back without a URL.");
            return { url };
        },
        async listSubscriptions(customer) {
            const json = await call("GET", "/v1/subscriptions", {
                customer,
                status: "all",
                limit: 100,
            });
            const data = json["data"];
            return (Array.isArray(data) ? data : []).flatMap((s) => {
                const sub = toSubscription(record(s));
                return sub ? [sub] : [];
            });
        },
        async cancelSubscriptions(customer) {
            for (const sub of await this.listSubscriptions(customer)) {
                if (LIVE_STATUSES.has(sub.status) && sub.metadata[META.user]) {
                    await call("DELETE", `/v1/subscriptions/${encodeURIComponent(sub.id)}`);
                }
            }
        },
        verify: (body, signature, now) => verifyEvent(body, signature, options.webhookSecret, now),
    };
}

/** Statuses in which a subscription still gives Pro until its period ends. */
export const LIVE_STATUSES: ReadonlySet<string> = new Set(["active", "trialing", "past_due"]);

// The stand-in.

export interface StandInRecord {
    checkouts: {
        id: string;
        url: string;
        mode: string;
        price: { interval: BillingInterval; amount: number; currency: string };
        metadata: Record<string, string>;
        customer: string | null;
        successUrl: string;
        cancelUrl: string;
    }[];
    portals: { id: string; url: string; customer: string; returnUrl: string }[];
    cancellations: { subscription: string; at: string }[];
}

export interface StandInStripe extends StripeApi {
    /** Takes a verified event's objects as Stripe's state, keeping the newest per subscription. */
    absorb(event: StripeEvent): void;
    /** What was created for this user or customer. */
    recordFor(query: { user?: string; customer?: string }): StandInRecord;
    checkout(id: string): StandInRecord["checkouts"][number] | undefined;
    portal(id: string): StandInRecord["portals"][number] | undefined;
    /** "Cancel plan" in the stand-in portal: the subscription ends at its period end. */
    cancelAtPeriodEnd(customer: string): void;
    /** Gives a test account a live subscription, as if it had paid. */
    seed(sub: Subscription, at: Date): void;
    /** Drops what the stand-in holds for a customer, when a test resets its account. */
    forget(customer: string): void;
}

export interface StandInOptions {
    webhookSecret: string;
    /** Origin the stand-in's Checkout and portal pages are served from. */
    pagesOrigin: string;
    /** Path the stand-in pages live under on that origin. */
    pagesPath: string;
    now?: () => Date;
}

/** Customer id the stand-in gives a user, matching what the e2e suite expects. */
export const standInCustomer = (userId: string) => `cus_${userId}`;

export function standInStripe(options: StandInOptions): StandInStripe {
    const now = options.now ?? (() => new Date());
    const checkouts: StandInRecord["checkouts"] = [];
    const portals: StandInRecord["portals"] = [];
    const cancellations: StandInRecord["cancellations"] = [];
    const subs = new Map<string, { sub: Subscription; at: number }>();
    const page = (kind: string, id: string) =>
        `${options.pagesOrigin}${options.pagesPath}/${kind}/${id}`;

    const put = (sub: Subscription, at: number) => {
        const known = subs.get(sub.id);
        if (!known || at >= known.at) subs.set(sub.id, { sub, at });
    };

    return {
        createCheckout(input) {
            const id = `cs_test_${randomUUID().replaceAll("-", "")}`;
            const entry = {
                id,
                url: page("checkout", id),
                mode: "subscription",
                price: {
                    interval: input.interval,
                    amount: PRICES[input.interval],
                    currency: "usd",
                },
                metadata: { [META.user]: input.userId, [META.interval]: input.interval },
                customer: input.customer,
                successUrl: input.successUrl,
                cancelUrl: input.cancelUrl,
            };
            checkouts.push(entry);
            return Promise.resolve({ id, url: entry.url });
        },
        createPortal(input) {
            const id = `bps_test_${randomUUID().replaceAll("-", "")}`;
            const entry = { id, url: page("portal", id), ...input };
            portals.push(entry);
            return Promise.resolve({ url: entry.url });
        },
        listSubscriptions(customer) {
            const list = [...subs.values()]
                .map((s) => s.sub)
                .filter((s) => s.customer === customer);
            return Promise.resolve(list);
        },
        cancelSubscriptions(customer) {
            const at = now();
            for (const { sub } of subs.values()) {
                if (sub.customer !== customer || !LIVE_STATUSES.has(sub.status)) continue;
                put({ ...sub, status: "canceled", currentPeriodEnd: at }, at.getTime() / 1000);
                cancellations.push({ subscription: sub.id, at: at.toISOString() });
            }
            return Promise.resolve();
        },
        verify: (body, signature, at) => verifyEvent(body, signature, options.webhookSecret, at),
        absorb(event) {
            const object = event.data.object;
            if (event.type.startsWith("customer.subscription.")) {
                const sub = toSubscription(object);
                if (sub) put(sub, event.created);
                return;
            }
            if (event.type !== "checkout.session.completed") return;
            // Stripe creates the subscription when Checkout completes.
            const id = idOf(object["subscription"]);
            const customer = idOf(object["customer"]);
            if (!id || !customer || subs.has(id)) return;
            const user = metadataOf(object)[META.user];
            const meta = metadataOf(object);
            const days = meta[META.interval] === "month" ? 31 : 366;
            put(
                {
                    id,
                    customer,
                    status: "active",
                    currentPeriodEnd: new Date((event.created + days * 86_400) * 1000),
                    cancelAtPeriodEnd: false,
                    metadata: user ? { [META.user]: user } : {},
                },
                event.created,
            );
        },
        recordFor(query) {
            const mine = (meta: Record<string, string>, customer: string | null) =>
                (query.user !== undefined && meta[META.user] === query.user) ||
                (query.customer !== undefined && customer === query.customer);
            const subIds = new Set(
                [...subs.values()]
                    .filter(({ sub }) => mine(sub.metadata, sub.customer))
                    .map(({ sub }) => sub.id),
            );
            return {
                checkouts: checkouts.filter((c) => mine(c.metadata, c.customer)),
                portals: portals.filter(
                    (p) =>
                        p.customer === query.customer ||
                        (query.user !== undefined && p.customer === standInCustomer(query.user)),
                ),
                cancellations: cancellations.filter((c) => subIds.has(c.subscription)),
            };
        },
        checkout: (id) => checkouts.find((c) => c.id === id),
        portal: (id) => portals.find((p) => p.id === id),
        cancelAtPeriodEnd(customer) {
            const at = now().getTime() / 1000;
            for (const { sub } of subs.values()) {
                if (sub.customer === customer && LIVE_STATUSES.has(sub.status)) {
                    put({ ...sub, cancelAtPeriodEnd: true }, at);
                }
            }
        },
        seed(sub, at) {
            put(sub, at.getTime() / 1000);
        },
        forget(customer) {
            for (const [id, { sub }] of subs) if (sub.customer === customer) subs.delete(id);
        },
    };
}

// Configuration, read here so the rest of the API never sees Stripe's keys.

const optional = <T extends z.ZodType>(schema: T) =>
    z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const StripeEnv = z.object({
    STRIPE_SECRET_KEY: optional(z.string().regex(/^(sk|rk)_(live|test)_/)),
    STRIPE_WEBHOOK_SECRET: optional(z.string().startsWith("whsec_")),
    CELLWISE_STRIPE_WEBHOOK_SECRET: optional(z.string().min(1)),
});

/** The webhook secret the stand-in signs with unless the environment names another. */
export const STAND_IN_WEBHOOK_SECRET = "whsec_cellwise_e2e";

export interface StripeSetup {
    env: Record<string, string | undefined>;
    production: boolean;
    standIns: boolean;
    webOrigin: string;
}

/**
 * The stand-in with CELLWISE_STAND_INS, the REST client when keys are set, and null otherwise,
 * which makes the billing routes answer 503. Production refuses to start without keys.
 */
export function stripeFromEnv(setup: StripeSetup): StripeApi | null {
    const parsed = StripeEnv.safeParse(setup.env);
    if (!parsed.success) {
        const key = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
        throw new StripeConfigError(`Invalid Stripe settings: ${key}.`);
    }
    const e = parsed.data;
    if (setup.standIns) {
        return standInStripe({
            webhookSecret:
                e.CELLWISE_STRIPE_WEBHOOK_SECRET ??
                e.STRIPE_WEBHOOK_SECRET ??
                STAND_IN_WEBHOOK_SECRET,
            pagesOrigin: setup.webOrigin,
            pagesPath: STAND_IN_PAGES,
        });
    }
    if (e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET) {
        return restStripe({
            secretKey: e.STRIPE_SECRET_KEY,
            webhookSecret: e.STRIPE_WEBHOOK_SECRET,
        });
    }
    if (setup.production) {
        throw new StripeConfigError(
            "Production needs STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.",
        );
    }
    return null;
}

/** Where the stand-in serves its Checkout and portal pages, under the test routes. */
export const STAND_IN_PAGES = "/api/v1/test/stripe/pages";

export const isStandIn = (stripe: StripeApi | null): stripe is StandInStripe =>
    stripe !== null && "absorb" in stripe;
