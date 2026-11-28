import { defineConfig, devices } from "@playwright/test";
import type { PlaywrightTestConfig } from "@playwright/test";
import { PORTS, startsLocally, URLS } from "./urls";

const CI = Boolean(process.env["CI"]);
// Locally the installed Chrome runs the Chromium projects, so no browser download is needed.
const chrome = CI ? {} : { channel: "chrome" };
const desktop = { ...devices["Desktop Chrome"], ...chrome };
const phone = { ...devices["Pixel 7"], ...chrome };

type WebServer = NonNullable<Extract<PlaywrightTestConfig["webServer"], unknown[]>>[number];
const servers: WebServer[] = [];
const api = `http://127.0.0.1:${String(PORTS.api)}`;

// The web app's dev server proxies /api to the API, so the API starts whenever the web app does.
if (startsLocally.api || startsLocally.web) {
    servers.push({
        command: "pnpm --filter @cellwise/api dev",
        url: `${api}/health`,
        reuseExistingServer: !CI,
        timeout: 60_000,
        env: { PORT: String(PORTS.api) },
    });
}
if (startsLocally.web) {
    servers.push({
        command: "pnpm --filter @cellwise/web dev",
        url: `http://127.0.0.1:${String(PORTS.web)}`,
        reuseExistingServer: !CI,
        timeout: 60_000,
        env: { CELLWISE_WEB_PORT: String(PORTS.web), CELLWISE_API_URL: api },
    });
}
if (startsLocally.site) {
    servers.push({
        // Astro moves its dev server to the background when an agent runs it, which Playwright reads
        // as an early exit. --ignore-lock keeps it in the foreground.
        command: "pnpm --filter @cellwise/site dev --ignore-lock",
        url: `http://127.0.0.1:${String(PORTS.site)}`,
        reuseExistingServer: !CI,
        timeout: 90_000,
        env: { CELLWISE_SITE_PORT: String(PORTS.site) },
    });
}

export default defineConfig({
    testDir: "tests",
    testMatch: "**/*.spec.ts",
    fullyParallel: true,
    forbidOnly: CI,
    retries: CI ? 1 : 0,
    reporter: CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
    projects: [
        { name: "site", testDir: "tests/site", use: { ...desktop, baseURL: URLS.site } },
        { name: "site-mobile", testDir: "tests/site", use: { ...phone, baseURL: URLS.site } },
        { name: "web", testDir: "tests/web", use: { ...desktop, baseURL: URLS.web } },
        {
            name: "web-webkit",
            testDir: "tests/web",
            use: { ...devices["Desktop Safari"], baseURL: URLS.web },
        },
        { name: "web-mobile", testDir: "tests/web", use: { ...phone, baseURL: URLS.web } },
        { name: "api", testDir: "tests/api", use: { baseURL: URLS.api } },
        { name: "cross", testDir: "tests/cross", use: { ...desktop, baseURL: URLS.web } },
    ],
    webServer: servers,
});
