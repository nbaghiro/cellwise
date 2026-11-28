import type { DbStatus, Health } from "@cellwise/contract";
import type { Db, UserRow } from "@cellwise/db";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { authRoutes, authTestRoutes, meRoutes, StandInAuth } from "./auth";
import type { AccountDeps, AuthProvider } from "./auth";
import { badgeRoutes } from "./badges";
import { catalogRoutes } from "./catalog";
import { type Config, loadConfig } from "./config";
import { ApiFailure, sendFailure, toFailure } from "./errors";
import { createLimiter, type Limiter } from "./limits";
import { type Log, writeLog } from "./log";
import { progressRoutes } from "./progress";
import { billing } from "./routes/billing";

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
        /** The Drizzle client the account routes use. */
        db?: Db;
    } | null;
    /** Sends an unhandled error to error tracking. */
    report: (err: unknown, context: ErrorContext) => void;
    log: Log;
    /** How long /health waits for the database before calling it down. */
    healthTimeoutMs: number;
    /** Neon Auth, or its stand-in, which is the default under stand-ins. */
    auth: AuthProvider | null;
    limiter: Limiter;
    /** Re-checks every completion's final sheet on the server. */
    recheck: boolean;
    /** Runs before an account is deleted, such as to cancel its subscription. */
    beforeDelete: (user: UserRow) => Promise<void>;
}

export function createApp(overrides: Partial<AppDeps> = {}) {
    const config = overrides.config ?? loadConfig({});
    const deps: AppDeps = {
        config,
        db: null,
        report: () => undefined,
        log: writeLog,
        healthTimeoutMs: 2000,
        auth: config.standIns ? new StandInAuth() : null,
        limiter: createLimiter(),
        recheck: false,
        beforeDelete: () => Promise.resolve(),
        ...overrides,
    };
    const account: AccountDeps = {
        config: deps.config,
        store: deps.db?.db ?? null,
        auth: deps.auth,
        limiter: deps.limiter,
        recheck: deps.recheck,
        beforeDelete: deps.beforeDelete,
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

    app.use(async (c, next) => {
        await next();
        c.header("X-Content-Type-Options", "nosniff");
        c.header("Referrer-Policy", "strict-origin-when-cross-origin");
        c.res.headers.delete("X-Powered-By");
    });

    // State-changing requests from another site's page are refused. Requests without an Origin
    // (servers, Stripe's webhook) carry no browser cookies to abuse and go through.
    app.use(async (c, next) => {
        const origin = c.req.header("origin");
        const safe = ["GET", "HEAD", "OPTIONS"].includes(c.req.method);
        const own = new URL(c.req.url).origin;
        const webhook = c.req.path === "/api/v1/billing/webhook";
        if (!safe && !webhook && origin && origin !== deps.config.webOrigin && origin !== own)
            throw new ApiFailure(403, "forbidden");
        await next();
    });

    if (deps.config.standIns)
        app.use(async (c, next) => {
            if (c.req.header(TEST_FAULT) === "throw") throw new Error("Test fault");
            await next();
        });

    // Up as soon as the process serves requests, whatever the database says.
    app.get("/live", (c) => c.json({ ok: true }));

    app.get("/health", async (c) => {
        const db = faulted(deps, c.req.header(TEST_FAULT)) ? "down" : await checkDb(deps);
        const body: Health = { ok: db !== "down", db };
        return c.json(body, body.ok ? 200 : 503);
    });

    app.route("/api/v1/auth", authRoutes(account));
    app.route("/api/v1/me", meRoutes(account));
    app.route("/api/v1", catalogRoutes(account));
    app.route("/api/v1/progress", progressRoutes(account));
    app.route("/api/v1", badgeRoutes(account));
    app.route("/api/v1/billing", billing);
    if (deps.config.standIns) {
        app.route("/api/v1/test", testRoutes(deps));
        app.route("/api/v1/test", authTestRoutes(account));
    }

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
    return new Hono().get("/db", async (c) => {
        const connected = (await checkDb(deps)) === "up";
        const applied = connected && deps.db?.applied ? await deps.db.applied() : [];
        return c.json({ connected, applied });
    });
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
