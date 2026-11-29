import type { DbStatus, Health } from "@cellwise/contract";
import type { Db, UserRow } from "@cellwise/db";
import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { matchedRoutes } from "hono/route";
import {
    authRoutes,
    authTestRoutes,
    meRoutes,
    requestNow,
    sessionReader,
    StandInAuth,
} from "./auth";
import type { AccountDeps, AuthProvider, TestSessionSetup } from "./auth";
import { badgeRoutes } from "./badges";
import { billingRoutes, drizzleBillingStore, standInStripeRoutes } from "./billing";
import type { BillingStore, Session } from "./billing";
import { catalogRoutes } from "./catalog";
import { type Config, loadConfig } from "./config";
import { ApiFailure, notImplemented, sendFailure, toFailure } from "./errors";
import { securityHeaders } from "./headers";
import { createLimiter, type Limiter } from "./limits";
import { type Log, writeLog } from "./log";
import { progressRoutes } from "./progress";
import type { EventQuery, ReportedEvent } from "./sentry";
import { isStandIn, META, standInCustomer } from "./stripe";
import type { StandInStripe, StripeApi } from "./stripe";

export interface ErrorContext {
    requestId: string;
    method: string;
    path: string;
    /** The matched route pattern, such as /api/v1/exercises/:unit/:exercise. */
    route: string;
    /** The signed-in account, by id only. */
    userId: string | null;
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
    /** The Sentry stand-in's events, served under /api/v1/test/sentry with stand-ins on. */
    sentryEvents: ((query: EventQuery) => readonly ReportedEvent[]) | null;
    log: Log;
    /** How long /health waits for the database before calling it down. */
    healthTimeoutMs: number;
    /** Neon Auth, or its stand-in, which is the default under stand-ins. */
    auth: AuthProvider | null;
    limiter: Limiter;
    /** Re-checks every completion's final sheet on the server. */
    recheck: boolean;
    /** Runs before an account is deleted. Billing's own cancellation runs first. */
    beforeDelete: (user: UserRow) => Promise<void>;
    /** Stripe, the stand-in, or null when billing isn't configured. */
    stripe: StripeApi | null;
    /** The account columns billing reads and writes. Defaults to the database's users table. */
    billingStore: BillingStore | null;
    /** The signed-in account behind a request. Defaults to the account session cookie. */
    session: ((c: Context) => Promise<Session | null>) | null;
}

export function createApp(overrides: Partial<AppDeps> = {}) {
    const config = overrides.config ?? loadConfig({});
    const deps: AppDeps = {
        config,
        db: null,
        report: () => undefined,
        sentryEvents: null,
        log: writeLog,
        healthTimeoutMs: 2000,
        auth: config.standIns ? new StandInAuth() : null,
        limiter: createLimiter(),
        recheck: false,
        beforeDelete: () => Promise.resolve(),
        stripe: null,
        billingStore: null,
        session: null,
        ...overrides,
    };
    const stripe = deps.stripe;
    const account: AccountDeps = {
        config: deps.config,
        store: deps.db?.db ?? null,
        auth: deps.auth,
        limiter: deps.limiter,
        log: deps.log,
        recheck: deps.recheck,
        beforeDelete: async (user) => {
            if (stripe && user.stripeCustomerId)
                await stripe.cancelSubscriptions(user.stripeCustomerId);
            await deps.beforeDelete(user);
        },
        afterTestSession: (setup) => {
            if (isStandIn(stripe)) matchStandInStripe(stripe, setup);
        },
        reportKept: (c, userId) => {
            const err = new Error("A deleted account's sign-in is still in Neon Auth");
            err.name = "SignInKept";
            deps.report(err, {
                requestId: c.get("requestId"),
                method: c.req.method,
                path: c.req.path,
                route: matchedRoute(c),
                userId,
            });
        },
    };
    const billingStore =
        deps.billingStore ?? (deps.db?.db ? drizzleBillingStore(deps.db.db) : null);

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

    app.use(securityHeaders(deps.config.standIns));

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
    if (billingStore) {
        const billing = billingRoutes({
            stripe,
            store: billingStore,
            session: deps.session ?? sessionReader(account),
            now: (c) => requestNow(c, deps.config),
            webOrigin: deps.config.webOrigin,
        });
        app.route("/api/v1/billing", billing);
    } else {
        app.all("/api/v1/billing/*", notImplemented);
    }
    if (deps.config.standIns) {
        app.route("/api/v1/test", testRoutes(deps));
        app.route("/api/v1/test", authTestRoutes(account));
    }

    app.notFound((c) => sendFailure(c, new ApiFailure(404, "not_found")));

    const readSession = sessionReader(account);
    app.onError(async (err, c) => {
        const failure = toFailure(err);
        if (failure) return sendFailure(c, failure);
        const session = await readSession(c).catch(() => null);
        const context: ErrorContext = {
            requestId: c.get("requestId"),
            method: c.req.method,
            path: c.req.path,
            route: matchedRoute(c),
            userId: session?.userId ?? null,
        };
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

/** The pattern of the route the request was headed for, so ids and handles stay out of reports. */
function matchedRoute(c: Context): string {
    const handler = matchedRoutes(c).find((r) => r.method !== "ALL" && !r.path.endsWith("*"));
    return handler?.path ?? c.req.path;
}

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
    const sentryEvents = deps.sentryEvents;
    if (sentryEvents)
        routes.get("/sentry", (c) =>
            c.json(sentryEvents({ request: c.req.query("request"), user: c.req.query("user") })),
        );
    return routes;
}

/** Gives a test account on Pro with a customer a live subscription in the Stripe stand-in. */
function matchStandInStripe(stripe: StandInStripe, { row, replaced, now }: TestSessionSetup): void {
    if (replaced) stripe.forget(standInCustomer(replaced));
    const customer = row.stripeCustomerId;
    if (!customer || !row.proUntil || row.proUntil <= now) return;
    stripe.seed(
        {
            id: `sub_${row.id}`,
            customer,
            status: "active",
            currentPeriodEnd: row.proUntil,
            cancelAtPeriodEnd: false,
            metadata: { [META.user]: row.id },
        },
        now,
    );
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
