import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";
import { initSentry, standInSentry } from "./sentry";

const context = (requestId: string, userId: string | null) => ({
    requestId,
    method: "POST",
    path: "/api/v1/progress/completions",
    route: "/api/v1/progress/completions",
    userId,
});

describe("initSentry", () => {
    it("is off without a DSN, and under NODE_ENV=test even with one", () => {
        expect(initSentry(loadConfig({})).events).toBeUndefined();
        const testing = loadConfig({
            NODE_ENV: "test",
            SENTRY_DSN: "https://k@o1.ingest.sentry.io/1",
        });
        expect(initSentry(testing).events).toBeUndefined();
    });

    it("records in memory with stand-ins on, whatever the DSN", () => {
        const config = loadConfig({
            CELLWISE_STAND_INS: "1",
            SENTRY_DSN: "https://k@o1.ingest.sentry.io/1",
        });
        expect(initSentry(config).events).toBeDefined();
    });
});

describe("standInSentry", () => {
    it("keeps the account by id only and filters by request and user", () => {
        const sentry = standInSentry({ env: "development", release: "dev" });
        sentry.report(new TypeError("bad"), context("r1", "user_1"));
        sentry.report("not an error", context("r2", null));
        expect(sentry.events?.({ user: "user_1" })).toEqual([
            {
                release: "dev",
                environment: "development",
                exception: { type: "TypeError", value: "bad" },
                request: { id: "r1", method: "POST", route: "/api/v1/progress/completions" },
                user: { id: "user_1" },
            },
        ]);
        const [second] = sentry.events?.({ request: "r2" }) ?? [];
        expect(second?.exception).toEqual({ type: "Error", value: "not an error" });
        expect(second).not.toHaveProperty("user");
    });
});
