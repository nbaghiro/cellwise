import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config";

const SECRET = "0123456789abcdef0123456789abcdef";
const NEON = { NEON_AUTH_BASE_URL: "https://ep-x.neonauth.test/neondb/auth" };

describe("loadConfig", () => {
    it("falls back to the local defaults", () => {
        expect(loadConfig({})).toEqual({
            env: "development",
            host: "127.0.0.1",
            port: 8143,
            databaseUrl: null,
            webOrigin: "http://localhost:8142",
            neonAuth: null,
            sentry: null,
            release: "dev",
            proxyHops: 1,
            logClientIp: false,
            standIns: false,
            standInAuthFile: null,
        });
    });

    it("reads every variable", () => {
        const config = loadConfig({
            NODE_ENV: "production",
            HOST: "0.0.0.0",
            PORT: "18343",
            DATABASE_URL: "postgres://u:p@db:5432/cellwise",
            WEB_URL: "https://app.cellwise.test/some/path",
            NEON_AUTH_BASE_URL: "https://ep-x.neonauth.test/neondb/auth/",
            NEON_AUTH_COOKIE_SECRET: SECRET,
            SENTRY_DSN: "https://key@o1.ingest.sentry.io/1",
            RENDER_GIT_COMMIT: "3f2a9c1",
            TRUSTED_PROXY_HOPS: "2",
            CELLWISE_LOG_CLIENT_IP: "1",
        });
        expect(config).toEqual({
            env: "production",
            host: "0.0.0.0",
            port: 18343,
            databaseUrl: "postgres://u:p@db:5432/cellwise",
            webOrigin: "https://app.cellwise.test",
            neonAuth: { baseUrl: "https://ep-x.neonauth.test/neondb/auth", cookieSecret: SECRET },
            sentry: { dsn: "https://key@o1.ingest.sentry.io/1", environment: "production" },
            release: "3f2a9c1",
            proxyHops: 2,
            logClientIp: true,
            standIns: false,
            standInAuthFile: null,
        });
    });

    it("treats empty values as unset", () => {
        const config = loadConfig({ SENTRY_DSN: "", DATABASE_URL: "", PORT: "" });
        expect(config.sentry).toBeNull();
        expect(config.databaseUrl).toBeNull();
        expect(config.port).toBe(8143);
    });

    it("names everything production is missing", () => {
        expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(
            "Production needs DATABASE_URL, WEB_URL and NEON_AUTH_BASE_URL.",
        );
    });

    it("turns the stand-ins on with CELLWISE_STAND_INS=1", () => {
        expect(loadConfig({ CELLWISE_STAND_INS: "1" }).standIns).toBe(true);
    });

    it.each([
        { NODE_ENV: "production" },
        { NODE_ENV: "production", WEB_URL: "https://app.cellwise.test" },
        { NODE_ENV: "production", DATABASE_URL: "postgres://u:p@db:5432/cellwise" },
        { NODE_ENV: "production", WEB_URL: "https://app.cellwise.test", DATABASE_URL: "" },
        { PORT: "nope" },
        { PORT: "70000" },
        { DATABASE_URL: "mysql://x@y/z" },
        { WEB_URL: "not a url" },
        { NODE_ENV: "staging" },
        { TRUSTED_PROXY_HOPS: "-1" },
        { TRUSTED_PROXY_HOPS: "two" },
        {
            NODE_ENV: "production",
            WEB_URL: "https://app.cellwise.test",
            DATABASE_URL: "postgres://u:p@db:5432/cellwise",
            ...NEON,
            NEON_AUTH_COOKIE_SECRET: SECRET,
            CELLWISE_STAND_INS: "1",
        },
        {
            NODE_ENV: "production",
            WEB_URL: "https://app.cellwise.test",
            DATABASE_URL: "postgres://u:p@db:5432/cellwise",
        },
        NEON,
        { NEON_AUTH_COOKIE_SECRET: SECRET },
        { ...NEON, NEON_AUTH_COOKIE_SECRET: "too short" },
        { NEON_AUTH_BASE_URL: "not a url", NEON_AUTH_COOKIE_SECRET: SECRET },
    ])("rejects %o", (env) => {
        expect(() => loadConfig(env)).toThrow(ConfigError);
    });
});
