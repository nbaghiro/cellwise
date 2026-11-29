import { describe, expect, it } from "vitest";
import { isStandIn, metadataOf, restStripe, stripeFromEnv, toSubscription } from "./stripe";

interface Call {
    url: string;
    method: string;
    body: string;
}

function fakeFetch(answers: Record<string, unknown>) {
    const calls: Call[] = [];
    const fn: typeof fetch = (input, init) => {
        const url = input instanceof Request ? input.url : String(input);
        const body = init?.body;
        calls.push({
            url,
            method: init?.method ?? "GET",
            body: body instanceof URLSearchParams ? body.toString() : "",
        });
        const path = new URL(url).pathname;
        return Promise.resolve(Response.json(answers[path] ?? {}));
    };
    return { calls, fn };
}

describe("the REST client", () => {
    it("looks the price up by its cellwise_ key and sends cellwise_ metadata", async () => {
        const { calls, fn } = fakeFetch({
            "/v1/prices": { data: [{ id: "price_year" }] },
            "/v1/checkout/sessions": { id: "cs_1", url: "https://checkout.stripe.com/c/cs_1" },
        });
        const stripe = restStripe({ secretKey: "sk_test", webhookSecret: "whsec_x", fetch: fn });
        const input = {
            userId: "u1",
            email: "a@b.test",
            customer: null,
            interval: "year" as const,
            successUrl: "https://app/billing?checkout=success",
            cancelUrl: "https://app/billing?checkout=cancelled",
        };
        expect(await stripe.createCheckout(input)).toEqual({
            id: "cs_1",
            url: "https://checkout.stripe.com/c/cs_1",
        });
        await stripe.createCheckout(input);
        expect(calls.filter((c) => c.url.includes("/v1/prices"))).toHaveLength(1);
        expect(calls[0]?.url).toContain("lookup_keys%5B%5D=cellwise_pro_yearly");
        const form = new URLSearchParams(calls[1]?.body);
        expect(form.get("line_items[0][price]")).toBe("price_year");
        expect(form.get("metadata[cellwise_user]")).toBe("u1");
        expect(form.get("subscription_data[metadata][cellwise_user]")).toBe("u1");
        expect(form.get("customer_email")).toBe("a@b.test");
        expect(form.has("customer")).toBe(false);
    });

    it("reads the period end from the subscription or its first item", () => {
        const base = { id: "sub_1", customer: "cus_1", status: "active", metadata: {} };
        expect(toSubscription({ ...base, current_period_end: 100 })?.currentPeriodEnd).toEqual(
            new Date(100_000),
        );
        expect(
            toSubscription({ ...base, items: { data: [{ current_period_end: 200 }] } })
                ?.currentPeriodEnd,
        ).toEqual(new Date(200_000));
        expect(toSubscription({ ...base })).toBeNull();
    });

    it("finds cellwise_ metadata on invoices through the subscription details", () => {
        const invoice = { parent: { subscription_details: { metadata: { cellwise_user: "u1" } } } };
        expect(metadataOf(invoice)).toEqual({ cellwise_user: "u1" });
        expect(metadataOf({ metadata: { other: "x" } })).toEqual({});
    });
});

describe("stripeFromEnv", () => {
    const setup = { production: false, standIns: false, webOrigin: "http://localhost:8142" };

    it("uses the stand-in with stand-ins on, and nothing without keys", () => {
        expect(isStandIn(stripeFromEnv({ ...setup, standIns: true, env: {} }))).toBe(true);
        expect(stripeFromEnv({ ...setup, env: {} })).toBeNull();
        const keys = { STRIPE_SECRET_KEY: "sk_test_1", STRIPE_WEBHOOK_SECRET: "whsec_1" };
        expect(isStandIn(stripeFromEnv({ ...setup, env: keys }))).toBe(false);
    });

    it("accepts restricted keys and refuses anything else", () => {
        const env = { STRIPE_SECRET_KEY: "rk_live_abc", STRIPE_WEBHOOK_SECRET: "whsec_1" };
        expect(isStandIn(stripeFromEnv({ ...setup, production: true, env }))).toBe(false);
        const wrong = { ...env, STRIPE_SECRET_KEY: "pk_live_abc" };
        expect(() => stripeFromEnv({ ...setup, production: true, env: wrong })).toThrow(
            /STRIPE_SECRET_KEY/,
        );
    });

    it("refuses production without keys", () => {
        expect(() => stripeFromEnv({ ...setup, production: true, env: {} })).toThrow(
            /STRIPE_SECRET_KEY/,
        );
    });
});
