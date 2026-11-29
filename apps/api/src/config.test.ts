import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config";

describe("loadConfig", () => {
    it("falls back to the local defaults", () => {
        expect(loadConfig({})).toEqual({
            env: "development",
            host: "127.0.0.1",
            port: 8143,
            databaseUrl: null,
            webOrigin: "http://localhost:8142",
            sentry: null,
            release: "dev",
            standIns: false,
        });
    });

    it("reads every variable", () => {
        const config = loadConfig({
            NODE_ENV: "production",
            HOST: "0.0.0.0",
            PORT: "18343",
            DATABASE_URL: "postgres://u:p@db:5432/cellwise",
            WEB_URL: "https://app.cellwise.test/some/path",
            SENTRY_DSN: "https://key@o1.ingest.sentry.io/1",
            RENDER_GIT_COMMIT: "3f2a9c1",
        });
        expect(config).toEqual({
            env: "production",
            host: "0.0.0.0",
            port: 18343,
            databaseUrl: "postgres://u:p@db:5432/cellwise",
            webOrigin: "https://app.cellwise.test",
            sentry: { dsn: "https://key@o1.ingest.sentry.io/1", environment: "production" },
            release: "3f2a9c1",
            standIns: false,
        });
    });

    it("treats empty values as unset", () => {
        const config = loadConfig({ SENTRY_DSN: "", DATABASE_URL: "", PORT: "" });
        expect(config.sentry).toBeNull();
        expect(config.databaseUrl).toBeNull();
        expect(config.port).toBe(8143);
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
        {
            NODE_ENV: "production",
            WEB_URL: "https://app.cellwise.test",
            DATABASE_URL: "postgres://u:p@db:5432/cellwise",
            CELLWISE_STAND_INS: "1",
        },
    ])("rejects %o", (env) => {
        expect(() => loadConfig(env)).toThrow(ConfigError);
    });
});
