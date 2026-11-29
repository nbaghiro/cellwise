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
    SENTRY_DSN: optional(z.url()),
    SENTRY_ENVIRONMENT: optional(z.string().min(1)),
    /** The release errors are filed under. Render sets RENDER_GIT_COMMIT to the deployed sha. */
    SENTRY_RELEASE: optional(z.string().min(1)),
    RENDER_GIT_COMMIT: optional(z.string().min(1)),
    /** "1" serves the test routes and reads the test headers. Never in production. */
    CELLWISE_STAND_INS: optional(z.enum(["0", "1"])),
});

export interface Config {
    env: "development" | "test" | "production";
    host: string;
    port: number;
    databaseUrl: string | null;
    /** The web app's origin, the only one CORS lets through. */
    webOrigin: string;
    sentry: { dsn: string; environment: string } | null;
    /** The git sha this build came from, or "dev" outside a deploy. */
    release: string;
    /** Test routes and headers for the e2e suite, in place of the third parties. */
    standIns: boolean;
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
    if (nodeEnv === "production") {
        const missing = (["DATABASE_URL", "WEB_URL"] as const).filter((key) => !e[key]);
        if (missing.length > 0) {
            throw new ConfigError(`Production needs ${missing.join(" and ")}.`);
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
        sentry: e.SENTRY_DSN
            ? { dsn: e.SENTRY_DSN, environment: e.SENTRY_ENVIRONMENT ?? nodeEnv }
            : null,
        release: e.SENTRY_RELEASE ?? e.RENDER_GIT_COMMIT ?? "dev",
        standIns: e.CELLWISE_STAND_INS === "1",
    };
}
