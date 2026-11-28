import type { DbStatus, Health } from "@cellwise/contract";
import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { type Config, loadConfig } from "./config";
import { billingRoutes, clock, standInStripeRoutes } from "./billing";
import type { BillingStore, Session } from "./billing";
import { ApiFailure, notImplemented, sendFailure, toFailure } from "./errors";
import { type Log, writeLog } from "./log";
import { badges } from "./routes/badges";
import { catalog } from "./routes/catalog";
import { progress } from "./routes/progress";
import { isStandIn } from "./stripe";
import type { StripeApi } from "./stripe";

export interface ErrorContext {
    requestId: string;
    method: string;
    path: string;
}

export interface AppDeps {
    config: Config;
    /** Absent when the API runs without a database. */
    db: {
        ping: () => Promise<void>;
        applied?: () => Promise<readonly { tag: string; hash: string }[]>;
    } | null;
    /** Sends an unhandled error to error tracking. */
    report: (err: unknown, context: ErrorContext) => void;
    log: Log;
    /** How long /health waits for the database before calling it down. */
    healthTimeoutMs: number;
    /** Stripe, the stand-in, or null when billing isn't configured. */
    stripe: StripeApi | null;
    /** The account columns billing reads and writes; null without a database. */
    billingStore: BillingStore | null;
    /** The signed-in account behind a request. */
    session: (c: Context) => Promise<Session | null>;
}

export function createApp(overrides: Partial<AppDeps> = {}) {
    const deps: AppDeps = {
        config: loadConfig({}),
        db: null,
        report: () => undefined,
        log: writeLog,
        healthTimeoutMs: 2000,
        stripe: null,
        billingStore: null,
        session: () => Promise.resolve(null),
        ...overrides,
    };

    const app = new Hono();

    // The id is always made here: an incoming X-Request-Id would let callers pick log ids.
    app.use(requestId({ headerName: "" }));
    app.use(async (c, next) => {
        await next();
        c.header("X-Request-Id", c.get("requestId"));
    });

    // Only the web app's origin gets CORS headers; other origins get none at all. Every response
    // varies on Origin, so a shared cache never serves a header-less copy to the web app.
    const allowCors = cors({ origin: deps.config.webOrigin, credentials: true, maxAge: 600 });
    app.use(async (c, next) => {
        if (c.req.header("origin") === deps.config.webOrigin) {
            // A preflight comes back as a response without reaching the routes.
            const preflight = await allowCors(c, next);
            if (preflight) c.res = preflight;
        } else {
            await next();
        }
        const vary = c.res.headers.get("Vary") ?? "";
        if (!/\borigin\b/i.test(vary)) c.header("Vary", "Origin", { append: true });
    });

    // Up as soon as the process serves requests, whatever the database says.
    app.get("/live", (c) => c.json({ ok: true }));

    app.get("/health", async (c) => {
        const db = faulted(deps, c.req.header(TEST_FAULT)) ? "down" : await checkDb(deps);
        const body: Health = { ok: db !== "down", db };
        return c.json(body, body.ok ? 200 : 503);
    });

    app.route("/api/v1/catalog", catalog);
    app.route("/api/v1/progress", progress);
    app.route("/api/v1/badges", badges);
    if (deps.billingStore) {
        const billing = billingRoutes({
            stripe: deps.stripe,
            store: deps.billingStore,
            session: deps.session,
            now: clock(deps.config.standIns),
            webOrigin: deps.config.webOrigin,
        });
        app.route("/api/v1/billing", billing);
    } else {
        app.all("/api/v1/billing/*", notImplemented);
    }
    if (deps.config.standIns) app.route("/api/v1/test", testRoutes(deps));

    app.notFound((c) => sendFailure(c, new ApiFailure(404, "not_found")));

    app.onError((err, c) => {
        const failure = toFailure(err);
        if (failure) return sendFailure(c, failure);
        const context = { requestId: c.get("requestId"), method: c.req.method, path: c.req.path };
        deps.log({
            level: "error",
            msg: err.message,
            name: err.name,
            ...context,
        });
        deps.report(err, context);
        return sendFailure(c, new ApiFailure(500, "server"));
    });

    return app;
}

const TEST_FAULT = "X-Cellwise-Test-Fault";

/** With stand-ins on, a request can ask to see the database as down. */
function faulted({ config }: AppDeps, fault: string | undefined): boolean {
    return config.standIns && fault === "db";
}

/** Routes the e2e suite reads, served only with stand-ins on. */
function testRoutes(deps: AppDeps) {
    const routes = new Hono().get("/db", async (c) => {
        const connected = (await checkDb(deps)) === "up";
        const applied = connected && deps.db?.applied ? await deps.db.applied() : [];
        return c.json({ connected, applied });
    });
    if (isStandIn(deps.stripe)) routes.route("/stripe", standInStripeRoutes(deps.stripe));
    return routes;
}

async function checkDb({ db, healthTimeoutMs }: AppDeps): Promise<DbStatus> {
    if (!db) return "skipped";
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            reject(new Error("Database ping timed out."));
        }, healthTimeoutMs);
    });
    try {
        await Promise.race([db.ping(), timeout]);
        return "up";
    } catch {
        return "down";
    } finally {
        clearTimeout(timer);
    }
}
