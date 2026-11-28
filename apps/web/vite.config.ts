import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

// CELLWISE_WEB_PORT and CELLWISE_API_URL move the app off its usual port, for runs from a worktree.
const port = Number(process.env["CELLWISE_WEB_PORT"] ?? 8142);
const api = process.env["CELLWISE_API_URL"] ?? "http://127.0.0.1:8143";

export default defineConfig({
    plugins: [solid()],
    server: {
        host: "127.0.0.1",
        port,
        strictPort: true,
        proxy: { "/api": api, "/health": api },
    },
    preview: { host: "127.0.0.1", port, strictPort: true },
});
