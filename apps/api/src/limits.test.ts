import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { clientIp, createLimiter, opens, RULES } from "./limits";
import { silent } from "./log";

function limited(clock: () => number) {
    const limiter = createLimiter({ ...RULES, progress: { max: 2, windowMs: 60_000 } }, clock);
    const app = createApp({ config: loadConfig({}), log: silent });
    app.get("/hit/:key", (c) => {
        limiter.hit(c, "progress", c.req.param("key"));
        return c.json({ ok: true });
    });
    return app;
}

describe("the rate limiter", () => {
    it("answers 429 with Retry-After once a key is over, and lets others through", async () => {
        const app = limited(() => 1_000);
        expect((await app.request("/hit/a")).status).toBe(200);
        expect((await app.request("/hit/a")).status).toBe(200);
        const over = await app.request("/hit/a");
        expect(over.status).toBe(429);
        expect(await over.json()).toEqual({ error: "rate_limited" });
        expect(over.headers.get("retry-after")).toBe("60");
        expect((await app.request("/hit/b")).status).toBe(200);
    });

    it("starts a new window once the old one has passed", async () => {
        let now = 0;
        const app = limited(() => now);
        for (let i = 0; i < 3; i++) await app.request("/hit/a");
        now = 60_001;
        expect((await app.request("/hit/a")).status).toBe(200);
    });
});

describe("the client address", () => {
    it("takes the entry the proxy added, not one the client wrote", async () => {
        const app = new Hono().get("/", (c) => c.text(clientIp(c)));
        const res = await app.request("/", { headers: { "X-Forwarded-For": "6.6.6.6, 10.0.0.9" } });
        expect(await res.text()).toBe("10.0.0.9");
    });
});

describe("the plan's limits", () => {
    it("opens free exercises for everyone and Pro ones on Pro or the trial", () => {
        expect(opens("free", "free")).toBe(true);
        expect(opens("pro", "free")).toBe(false);
        expect(opens("pro", "trial")).toBe(true);
        expect(opens("pro", "pro")).toBe(true);
    });
});
