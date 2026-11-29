import { readFileSync } from "node:fs";
import sitemap from "@astrojs/sitemap";
import { defineConfig, envField } from "astro/config";

// CELLWISE_SITE_PORT moves the site off its usual port, for runs from a worktree.
const port = Number(process.env.CELLWISE_SITE_PORT ?? 8144);
// The dev server needs inline scripts for its own tooling, so only the preview gets the policies.
const previewing = process.argv.includes("preview");

/**
 * The headers render.yaml gives this static site on every path, so `astro preview`, and the
 * production-build e2e projects with it, run under the same policies as the deploy.
 * @param {string} service
 * @returns {Record<string, string>}
 */
function renderHeaders(service) {
    const lines = readFileSync(new URL("../../render.yaml", import.meta.url), "utf8").split("\n");
    const start = lines.findIndex((line) => line.trim() === `name: ${service}`);
    if (start < 0) throw new Error(`render.yaml has no service ${service}`);
    const end = lines.findIndex((line, i) => i > start && line.startsWith("    - type:"));
    const block = lines.slice(start, end < 0 ? undefined : end);
    /** @type {Record<string, string>} */
    const headers = {};
    const at = block.findIndex((line) => line.trim() === "headers:");
    let path = "";
    let name = "";
    for (let i = at + 1; at >= 0 && i < block.length; i++) {
        const line = block[i] ?? "";
        const field = /^\s*(?:- )?(path|name|value): (.*)$/.exec(line);
        if (!field) {
            if (/^\s{0,6}\S/.test(line)) break;
            continue;
        }
        const [, key, raw = ""] = field;
        if (key === "path") path = raw;
        else if (key === "name") name = raw;
        else {
            const indent = line.search(/\S/);
            const folded = [];
            while (raw === ">-" && (block[i + 1]?.search(/\S/) ?? 0) > indent)
                folded.push((block[++i] ?? "").trim());
            if (path === "/*") headers[name] = raw === ">-" ? folded.join(" ") : raw;
        }
    }
    return headers;
}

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
    server: {
        host: "127.0.0.1",
        port,
        headers: previewing ? renderHeaders("cellwise-site") : {},
    },
    // Astro moves to the next port when its own is taken, which lands on Postgres or a sibling.
    vite: {
        server: { strictPort: true },
        preview: { strictPort: true },
        // Scripts always ship as files, so the content security policy can refuse inline ones.
        build: { assetsInlineLimit: (file) => (file.endsWith(".js") ? false : undefined) },
    },
    devToolbar: { enabled: false },
});
