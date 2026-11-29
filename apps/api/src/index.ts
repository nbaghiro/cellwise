import { createDb } from "@cellwise/db";
import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { AuthConfigError, authFromEnv } from "./auth";
import { recheckFromEnv } from "./recheck";
import { ConfigError, loadConfig } from "./config";
import { writeLog } from "./log";
import { initSentry } from "./sentry";
import { createShutdown } from "./shutdown";
import { StripeConfigError, stripeFromEnv } from "./stripe";

let config;
let stripe;
let db;
let auth;
try {
    config = loadConfig(process.env);
    stripe = stripeFromEnv({
        env: process.env,
        production: config.env === "production",
        standIns: config.standIns,
        webOrigin: config.webOrigin,
    });
    db = config.databaseUrl ? createDb(config.databaseUrl, { connectTimeout: 2 }) : null;
    auth = authFromEnv(config, process.env, db?.db ?? null);
} catch (err) {
    const known =
        err instanceof ConfigError ||
        err instanceof StripeConfigError ||
        err instanceof AuthConfigError;
    if (!known) throw err;
    process.stderr.write(`${err.message}\n`);
    process.exit(1);
}

const reporter = initSentry(config);
const app = createApp({
    config,
    db,
    report: reporter.report,
    sentryEvents: reporter.events ?? null,
    log: writeLog,
    auth,
    recheck: recheckFromEnv(process.env),
    stripe,
});

const { host, port } = config;
const server = serve({ fetch: app.fetch, hostname: host, port }, () => {
    writeLog({
        level: "info",
        msg: `API on http://${host}:${String(port)}`,
        db: db ? "configured" : "skipped",
        sentry: config.standIns ? "stand-in" : config.sentry ? "on" : "off",
    });
});

const shutdown = createShutdown({
    closeServer: () =>
        new Promise<void>((resolve, reject) => {
            server.close((err) => {
                if (err) reject(err);
                else resolve();
            });
        }),
    cleanup: [async () => db?.close(), () => reporter.flush(2000)],
    timeoutMs: 10_000,
    exit: (code) => process.exit(code),
    log: writeLog,
});

for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.on(signal, () => {
        shutdown(signal).catch(() => process.exit(1));
    });
}
