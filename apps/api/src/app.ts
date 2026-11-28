import type { DbStatus, Health } from "@cellwise/contract";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { type Config, loadConfig } from "./config";
import { ApiFailure, sendFailure, toFailure } from "./errors";
import { type Log, writeLog } from "./log";
import { badges } from "./routes/badges";
import { billing } from "./routes/billing";
import { catalog } from "./routes/catalog";
import { progress } from "./routes/progress";

export interface ErrorContext {
    requestId: string;
    method: string;
    path: string;
}

export interface AppDeps {
    config: Config;
    /** Absent when the API runs without a database. */
    db: { ping: () => Promise<void> } | null;
    /** Sends an unhandled error to error tracking. */
    report: (err: unknown, context: ErrorContext) => void;
    log: Log;
    /** How long /health waits for the database before calling it down. */
    healthTimeoutMs: number;
}

export function createApp(overrides: Partial<AppDeps> = {}) {
    const deps: AppDeps = {
        config: loadConfig({}),
        db: null,
        report: () => undefined,
        log: writeLog,
        healthTimeoutMs: 2000,
        ...overrides,
    };

    const app = new Hono();

    app.use(requestId());

    // Only the web app's origin gets CORS headers; other origins get none at all.
    const allowCors = cors({ origin: deps.config.webOrigin, credentials: true, maxAge: 600 });
    app.use(async (c, next) => {
        if (c.req.header("origin") === deps.config.webOrigin) return allowCors(c, next);
        await next();
        return undefined;
    });

    app.get("/health", async (c) => {
        const db = await checkDb(deps);
        const body: Health = { ok: db !== "down", db };
        return c.json(body, body.ok ? 200 : 503);
    });

    app.route("/api/v1/catalog", catalog);
    app.route("/api/v1/progress", progress);
    app.route("/api/v1/badges", badges);
    app.route("/api/v1/billing", billing);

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
