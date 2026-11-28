import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

// CELLWISE_SITE_PORT moves the site off its usual port, for runs from a worktree.
const port = Number(process.env.CELLWISE_SITE_PORT ?? 8144);

export default defineConfig({
    site: process.env.SITE_URL ?? "http://localhost:8144",
    output: "static",
    integrations: [sitemap()],
    server: { host: "127.0.0.1", port },
    // Astro moves to the next port when its own is taken, which lands on Postgres or a sibling.
    vite: { server: { strictPort: true }, preview: { strictPort: true } },
    devToolbar: { enabled: false },
});
