import { z } from "zod";

// An empty value in .env means "not set", so `SENTRY_DSN=` leaves Sentry off.
const optional = <T extends z.ZodType>(schema: T) =>
    z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const EnvSchema = z.object({
    NODE_ENV: optional(z.enum(["development", "test", "production"])),
    HOST: optional(z.string().min(1)),
    PORT: optional(z.coerce.number().int().min(1).max(65_535)),
    /** Outside production the API can run without it, and /health reports it as skipped. */
    DATABASE_URL: optional(z.url({ protocol: /^postgres(ql)?$/ })),
    /** Required in production; locally it falls back to the web app's dev origin. */
    WEB_URL: optional(z.url({ protocol: /^https?$/ })),
    /** The Auth URL from the Neon console. Required in production, with the secret below. */
    NEON_AUTH_BASE_URL: optional(z.url({ protocol: /^https?$/ })),
    /** Signs the session cache the Neon Auth SDK keeps. */
    NEON_AUTH_COOKIE_SECRET: optional(
        z.string().min(32, "Use at least 32 characters, such as from openssl rand -base64 32."),
    ),
    SENTRY_DSN: optional(z.url()),
    SENTRY_ENVIRONMENT: optional(z.string().min(1)),
    /** The release errors are filed under. Render sets RENDER_GIT_COMMIT to the deployed sha. */
    SENTRY_RELEASE: optional(z.string().min(1)),
    RENDER_GIT_COMMIT: optional(z.string().min(1)),
    /** How many of our proxies add to X-Forwarded-For. 0 uses the connection's address. */
    TRUSTED_PROXY_HOPS: optional(z.coerce.number().int().min(0).max(5)),
    /** "1" logs each sign-in request's forwarded chain, to set the hops on a new host. */
    CELLWISE_LOG_CLIENT_IP: optional(z.enum(["0", "1"])),
    /** "1" serves the test routes and reads the test headers. Never in production. */
    CELLWISE_STAND_INS: optional(z.enum(["0", "1"])),
    /** With stand-ins, a file the stand-in keeps its users in, so they outlive a restart. */
    CELLWISE_STAND_IN_AUTH_FILE: optional(z.string().min(1)),
});

export interface Config {
    env: "development" | "test" | "production";
    host: string;
    port: number;
    databaseUrl: string | null;
    /** The web app's origin, the only one CORS lets through. */
    webOrigin: string;
    /** Without it, outside production, sign-in says it isn't set up. */
    neonAuth: { baseUrl: string; cookieSecret: string } | null;
    sentry: { dsn: string; environment: string } | null;
    /** The git sha this build came from, or "dev" outside a deploy. */
    release: string;
    /** How many X-Forwarded-For entries, from the right, our own proxies added. */
    proxyHops: number;
    logClientIp: boolean;
    /** Test routes and headers for the e2e suite, in place of the third parties. */
    standIns: boolean;
    /** Where the stand-in keeps its users; null keeps them in memory only. */
    standInAuthFile: string | null;
}

export class ConfigError extends Error {
    override name = "ConfigError";
}

export function loadConfig(env: Record<string, string | undefined>): Config {
    const parsed = EnvSchema.safeParse(env);
    if (!parsed.success) {
        const lines = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
        throw new ConfigError(`Invalid environment.\n${lines.join("\n")}`);
    }
    const e = parsed.data;
    const nodeEnv = e.NODE_ENV ?? "development";
    if (Boolean(e.NEON_AUTH_BASE_URL) !== Boolean(e.NEON_AUTH_COOKIE_SECRET)) {
        throw new ConfigError("Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET together.");
    }
    if (nodeEnv === "production") {
        const required = ["DATABASE_URL", "WEB_URL", "NEON_AUTH_BASE_URL"] as const;
        const missing = required.filter((key) => !e[key]);
        if (missing.length > 0) {
            const last = missing.pop();
            const list = missing.length > 0 ? `${missing.join(", ")} and ${last}` : last;
            throw new ConfigError(`Production needs ${list ?? ""}.`);
        }
        if (e.CELLWISE_STAND_INS === "1") {
            throw new ConfigError("Production can't run with CELLWISE_STAND_INS.");
        }
    }
    return {
        env: nodeEnv,
        host: e.HOST ?? "127.0.0.1",
        port: e.PORT ?? 8143,
        databaseUrl: e.DATABASE_URL ?? null,
        webOrigin: new URL(e.WEB_URL ?? "http://localhost:8142").origin,
        neonAuth:
            e.NEON_AUTH_BASE_URL && e.NEON_AUTH_COOKIE_SECRET
                ? {
                      baseUrl: e.NEON_AUTH_BASE_URL.replace(/\/+$/, ""),
                      cookieSecret: e.NEON_AUTH_COOKIE_SECRET,
                  }
                : null,
        sentry: e.SENTRY_DSN
            ? { dsn: e.SENTRY_DSN, environment: e.SENTRY_ENVIRONMENT ?? nodeEnv }
            : null,
        release: e.SENTRY_RELEASE ?? e.RENDER_GIT_COMMIT ?? "dev",
        proxyHops: e.TRUSTED_PROXY_HOPS ?? 1,
        logClientIp: e.CELLWISE_LOG_CLIENT_IP === "1",
        standIns: e.CELLWISE_STAND_INS === "1",
        standInAuthFile: e.CELLWISE_STAND_IN_AUTH_FILE ?? null,
    };
}
