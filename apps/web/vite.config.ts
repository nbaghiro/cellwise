import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

// CELLWISE_WEB_PORT moves the app off its usual port, for runs from a worktree.
// CELLWISE_WEB_API_PROXY points /api and /health at another API.
const port = Number(process.env["CELLWISE_WEB_PORT"] ?? 8142);
const api = process.env["CELLWISE_WEB_API_PROXY"] ?? "http://127.0.0.1:8143";

export default defineConfig({
    plugins: [solid()],
    // Scan every screen and format up front, so a lazily loaded one never finds a new dependency
    // mid-session and makes the dev server reload under the page.
    optimizeDeps: { entries: ["index.html", "src/**/*.tsx"] },
    server: {
        host: "127.0.0.1",
        port,
        strictPort: true,
        proxy: { "/api": api, "/health": api },
    },
    preview: { host: "127.0.0.1", port, strictPort: true },
});
