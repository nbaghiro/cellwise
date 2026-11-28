import sitemap from "@astrojs/sitemap";
import { defineConfig, envField } from "astro/config";

// CELLWISE_SITE_PORT moves the site off its usual port, for runs from a worktree.
const port = Number(process.env.CELLWISE_SITE_PORT ?? 8144);

export default defineConfig({
    site: process.env.SITE_URL ?? "http://localhost:8144",
    output: "static",
    // Pages live at /privacy rather than /privacy/, so links, canonicals and the sitemap agree.
    trailingSlash: "never",
    build: { format: "file" },
    // The 404 page stays out of the sitemap.
    integrations: [sitemap({ filter: (page) => !/\/404\/?$/.test(page) })],
    env: {
        schema: {
            // The learner app, for Log in, Start for free and the footer's app links.
            WEB_URL: envField.string({
                context: "server",
                access: "public",
                url: true,
                default: "http://localhost:8142",
            }),
            // Only the production build sets this. Every other build, previews and staging among
            // them, serves robots.txt as Disallow and marks each page noindex.
            SITE_INDEXABLE: envField.boolean({
                context: "server",
                access: "public",
                default: false,
            }),
        },
    },
    server: { host: "127.0.0.1", port },
    // Astro moves to the next port when its own is taken, which lands on Postgres or a sibling.
    vite: { server: { strictPort: true }, preview: { strictPort: true } },
    devToolbar: { enabled: false },
});
