import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { API_HEADERS } from "./headers";
import { silent } from "./log";

const WEB = "http://localhost:8142";

function app(standIns = false) {
    const env = { WEB_URL: WEB, ...(standIns ? { CELLWISE_STAND_INS: "1" } : {}) };
    return createApp({ config: loadConfig(env), log: silent });
}

describe("security headers", () => {
    it("go on every response, errors included", async () => {
        for (const path of ["/health", "/api/v1/nope"]) {
            const res = await app().request(path);
            for (const [name, value] of Object.entries(API_HEADERS))
                expect(res.headers.get(name), `${path} ${name}`).toBe(value);
            expect(res.headers.has("X-Powered-By")).toBe(false);
        }
    });

    it("refuse every source, since the API serves no pages", () => {
        expect(API_HEADERS["Content-Security-Policy"]).toContain("default-src 'none'");
        expect(API_HEADERS["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    });

    it("leave the policy off the stand-ins' HTML pages and on their JSON", async () => {
        const page = await app(true).request("/api/v1/auth/google?return=/library");
        expect(page.headers.get("Content-Type")).toMatch(/^text\/html/);
        expect(page.headers.has("Content-Security-Policy")).toBe(false);
        expect(page.headers.get("X-Frame-Options")).toBe("DENY");
        const json = await app(true).request("/health");
        expect(json.headers.get("Content-Security-Policy")).toBe(
            API_HEADERS["Content-Security-Policy"],
        );
    });
});

const read = (file: string) =>
    readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8").split("\n");

/** One service's lines from a Render blueprint. */
function service(lines: string[], name: string): string[] {
    const start = lines.findIndex((line) => line.trim() === `name: ${name}`);
    expect(start, name).toBeGreaterThan(0);
    const end = lines.findIndex((line, i) => i > start && line.startsWith("    - type:"));
    return lines.slice(start, end < 0 ? undefined : end);
}

/** The lines under one of a service's keys, such as headers or envVars. */
function section(lines: string[], key: string): string[] {
    const start = lines.findIndex((line) => line === `      ${key}:`);
    if (start < 0) return [];
    const end = lines.findIndex((line, i) => i > start && /^\s{0,6}\S/.test(line));
    return lines.slice(start + 1, end < 0 ? undefined : end);
}

const production = read("render.yaml");
const staging = read("render.staging.yaml");
const pairs = ["api", "web", "site"].map((s) => [`cellwise-${s}`, `cellwise-staging-${s}`]);

describe("render blueprints", () => {
    it("give staging the same headers as production", () => {
        for (const [prod = "", stage = ""] of pairs) {
            const headers = section(service(production, prod), "headers");
            expect(headers).toEqual(section(service(staging, stage), "headers"));
        }
        expect(section(service(production, "cellwise-web"), "headers").length).toBeGreaterThan(0);
        expect(section(service(production, "cellwise-site"), "headers").length).toBeGreaterThan(0);
    });

    it("never commit a secret", () => {
        const secret = /^(DATABASE_URL|NEON_AUTH_BASE_URL|STRIPE_\w+|(VITE_)?SENTRY_DSN)$/;
        for (const lines of [production, staging]) {
            lines.forEach((line, i) => {
                const key = /- key: (\S+)/.exec(line)?.[1];
                if (key && secret.test(key)) expect(lines[i + 1]?.trim(), key).toBe("sync: false");
                if (key === "NEON_AUTH_COOKIE_SECRET")
                    expect(lines[i + 1]?.trim()).toBe("generateValue: true");
            });
        }
    });

    it("migrate before each API deploy and check /health", () => {
        for (const lines of [
            service(production, "cellwise-api"),
            service(staging, "cellwise-staging-api"),
        ]) {
            expect(lines).toContain("      preDeployCommand: pnpm db:migrate");
            expect(lines).toContain("      healthCheckPath: /health");
        }
    });

    it("let search engines into the production site only", () => {
        const indexable = (lines: string[]) => {
            const env = section(lines, "envVars");
            const at = env.findIndex((line) => line.trim() === "- key: SITE_INDEXABLE");
            return env[at + 1]?.trim();
        };
        expect(indexable(service(production, "cellwise-site"))).toBe('value: "true"');
        expect(indexable(service(staging, "cellwise-staging-site"))).toBe('value: "false"');
    });
});
