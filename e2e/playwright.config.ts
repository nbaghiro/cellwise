import { defineConfig, devices } from "@playwright/test";
import type { PlaywrightTestConfig, Project } from "@playwright/test";
import { OBSERVABILITY_CONNECT_SRC, OBSERVABILITY_ENV } from "./src/support/observability";
import { PICKER_ACCOUNTS } from "./src/support/picker";
import { API_TARGET, PORTS, reuseServers, startsLocally, URLS } from "./urls";

const CI = Boolean(process.env["CI"]);
// Locally the installed Chrome runs the Chromium projects, so no browser download is needed.
const chrome = CI ? {} : { channel: "chrome" };
const PLAYTHROUGH = /content-playthrough\.spec\.ts$/;
const desktop = { ...devices["Desktop Chrome"], ...chrome };
const phone = { ...devices["Pixel 7"], ...chrome };

// Journeys that differ by browser engine or by the 641 to 1000px layout run in the extra web
// projects too: the shell, the grid's keys and the exercise formats.
const engineSpecs = [
    /web\/app-shell\.spec\.ts$/,
    /web\/grid-keys\.spec\.ts$/,
    /web\/fmt-.*\.spec\.ts$/,
];

const projects: Project[] = [
    { name: "site", testDir: "tests/site", use: { ...desktop, baseURL: URLS.site } },
    { name: "site-mobile", testDir: "tests/site", use: { ...phone, baseURL: URLS.site } },
    // The built site, for what only build output has: real 404s, the sitemap and the meta tags.
    {
        name: "site-build",
        testDir: "tests",
        testMatch: [
            /site\/site-(skeleton|404|seo|og|unitpage)\.spec\.ts$/,
            /site-build\/.*\.spec\.ts$/,
        ],
        use: { ...desktop, baseURL: URLS.sitePreview },
    },
    {
        name: "web",
        testDir: "tests/web",
        testIgnore: PLAYTHROUGH,
        use: { ...desktop, baseURL: URLS.web },
    },
    {
        name: "web-webkit",
        testDir: "tests/web",
        testIgnore: PLAYTHROUGH,
        use: { ...devices["Desktop Safari"], baseURL: URLS.web },
    },
    // The whole catalogue played through, in projects of its own so CI can give it its own shards.
    {
        name: "content",
        testDir: "tests/web",
        testMatch: PLAYTHROUGH,
        use: { ...desktop, baseURL: URLS.web },
    },
    {
        name: "content-webkit",
        testDir: "tests/web",
        testMatch: PLAYTHROUGH,
        use: { ...devices["Desktop Safari"], baseURL: URLS.web },
    },
    {
        name: "web-firefox",
        testDir: "tests",
        testMatch: engineSpecs,
        use: { ...devices["Desktop Firefox"], baseURL: URLS.web },
    },
    {
        name: "web-tablet",
        testDir: "tests",
        testMatch: engineSpecs,
        use: { ...devices["iPad Mini"], baseURL: URLS.web },
    },
    { name: "web-mobile", testDir: "tests/web", use: { ...phone, baseURL: URLS.web } },
    // The built web app, for what the dev server hides: the SPA fallback on deep links and the
    // routes that must not ship.
    {
        name: "web-build",
        testDir: "tests",
        testMatch: [/web\/app-(routes|notfound)\.spec\.ts$/, /web-build\/.*\.spec\.ts$/],
        use: { ...desktop, baseURL: URLS.webPreview },
    },
    { name: "api", testDir: "tests/api", use: { baseURL: URLS.api } },
    { name: "cross", testDir: "tests/cross", use: { ...desktop, baseURL: URLS.web } },
    // Snapshots at the size the references were designed at, with motion off before the first
    // script runs. Baselines are approved from CI's Linux Chromium only (see .docs/e2e-surfaces.md).
    {
        name: "visual",
        testDir: "tests/visual",
        use: {
            ...devices["Desktop Chrome"],
            viewport: { width: 1440, height: 900 },
            contextOptions: { reducedMotion: "reduce" },
            baseURL: URLS.web,
        },
    },
];

// Servers start only for the projects being run, read from --project on the command line.
const requested = process.argv.flatMap((arg, i, all) => {
    if (arg.startsWith("--project=")) return [arg.slice("--project=".length)];
    if (arg === "--project" && all[i + 1]) return [all[i + 1] ?? ""];
    return [];
});
const glob = (pattern: string) =>
    new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
const runs = (...names: string[]) =>
    requested.length === 0 || requested.some((p) => names.some((name) => glob(p).test(name)));

const needs = {
    web: runs(
        "web",
        "web-webkit",
        "web-firefox",
        "web-tablet",
        "web-mobile",
        "content",
        "content-webkit",
        "cross",
        "visual",
    ),
    webPreview: runs("web-build"),
    site: runs("site", "site-mobile", "cross", "visual"),
    sitePreview: runs("site-build"),
};
const needsApi = runs("api") || needs.web || needs.webPreview;

type WebServer = NonNullable<Extract<PlaywrightTestConfig["webServer"], unknown[]>>[number];
const servers: WebServer[] = [];
const server = (url: string, command: string, env: Record<string, string>, timeout = 60_000) => {
    servers.push({ command, url, env, timeout, reuseExistingServer: reuseServers });
};
const at = (port: number) => `http://127.0.0.1:${String(port)}`;

// The web app's servers proxy /api and /health to API_TARGET, so a local API starts whenever a web
// project runs, unless CELLWISE_API_URL names one already running.
if (startsLocally.api && needsApi) {
    // WEB_URL is the one origin the API sends CORS headers to.
    // With stand-ins on, the API runs against the Postgres from docker-compose, or DATABASE_URL.
    const standIns = process.env["CELLWISE_STAND_INS"] === "1";
    const database =
        process.env["DATABASE_URL"] ?? "postgres://cellwise:cellwise@127.0.0.1:8145/cellwise";
    // /live answers without the database, so a missing Postgres fails in globalSetup with a reason
    // instead of a webServer timeout over every project.
    server(`${at(PORTS.api)}/live`, "pnpm --filter @cellwise/api dev", {
        PORT: String(PORTS.api),
        WEB_URL: URLS.web,
        // The stand-in keeps its users in memory here, whatever a local .env says.
        CELLWISE_STAND_IN_AUTH_FILE: "",
        ...(standIns ? { DATABASE_URL: database } : {}),
    });
    // global-setup.ts reads this to check Postgres is up before any test runs.
    if (standIns) process.env["CELLWISE_E2E_DATABASE"] = database;
}
// Vite locks one dev process per project, whatever the port. --bypass-lock lets a run from the same
// checkout start beside `pnpm dev` or beside a run on another port base.
if (startsLocally.web && needs.web) {
    server(at(PORTS.web), "pnpm --filter @cellwise/web dev --bypass-lock", {
        CELLWISE_WEB_PORT: String(PORTS.web),
        CELLWISE_WEB_API_PROXY: API_TARGET,
        VITE_CELLWISE_SITE_URL: URLS.site,
        // The dev server lists the picker's accounts; the build below leaves it off (AUTH-PICKER).
        VITE_DEMO_ACCOUNTS: JSON.stringify(PICKER_ACCOUNTS),
        ...OBSERVABILITY_ENV,
    });
}
if (startsLocally.webPreview && needs.webPreview) {
    server(
        at(PORTS.webPreview),
        "pnpm --filter @cellwise/web build && pnpm --filter @cellwise/web preview --bypass-lock",
        {
            CELLWISE_WEB_PORT: String(PORTS.webPreview),
            CELLWISE_WEB_API_PROXY: API_TARGET,
            VITE_CELLWISE_SITE_URL: URLS.site,
            ...OBSERVABILITY_ENV,
            CELLWISE_PREVIEW_CONNECT_SRC: OBSERVABILITY_CONNECT_SRC,
            VITE_DEMO_ACCOUNTS: "",
        },
        180_000,
    );
}
if (startsLocally.site && needs.site) {
    // Astro moves its dev and preview servers to the background when an agent runs them, which
    // Playwright reads as an early exit. --ignore-lock keeps them in the foreground.
    server(
        at(PORTS.site),
        "pnpm --filter @cellwise/site dev --ignore-lock",
        { CELLWISE_SITE_PORT: String(PORTS.site), WEB_URL: URLS.web, SITE_INDEXABLE: "true" },
        90_000,
    );
}
if (startsLocally.sitePreview && needs.sitePreview) {
    server(
        at(PORTS.sitePreview),
        "pnpm --filter @cellwise/site build && pnpm --filter @cellwise/site preview --ignore-lock",
        {
            CELLWISE_SITE_PORT: String(PORTS.sitePreview),
            SITE_URL: URLS.sitePreview,
            SITE_INDEXABLE: "true",
            WEB_URL: URLS.web,
        },
        180_000,
    );
}
if (startsLocally.scratchpad) {
    server(at(PORTS.scratchpad), "pnpm -w run scratchpad", {
        CELLWISE_SCRATCHPAD_PORT: String(PORTS.scratchpad),
    });
}

export default defineConfig({
    testDir: "tests",
    testMatch: "**/*.spec.ts",
    fullyParallel: true,
    forbidOnly: CI,
    // No retries, so neither CI nor the full local run before a merge hides a flaky test. Local
    // surface and changed runs pass --retries=1 (scripts/e2e-run.ts) for timing blips on a busy
    // machine; a test that passes only on retry shows as flaky there.
    retries: 0,
    failOnFlakyTests: CI,
    globalSetup: "./global-setup.ts",
    reporter: CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
    projects,
    webServer: servers,
});
