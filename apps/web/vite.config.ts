import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { catalog, exerciseId, outlineOf } from "@cellwise/content";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import solid from "vite-plugin-solid";

// CELLWISE_WEB_PORT moves the app off its usual port, for runs from a worktree.
// CELLWISE_WEB_API_PROXY points /api and /health at another API.
const port = Number(process.env["CELLWISE_WEB_PORT"] ?? 8142);
const api = process.env["CELLWISE_WEB_API_PROXY"] ?? "http://127.0.0.1:8143";

/**
 * The headers render.yaml gives this static site on every path, so `vite preview`, and the
 * production-build e2e projects with it, run under the same policies as the deploy.
 */
function renderHeaders(service: string): Record<string, string> {
    const lines = readFileSync(new URL("../../render.yaml", import.meta.url), "utf8").split("\n");
    const start = lines.findIndex((line) => line.trim() === `name: ${service}`);
    if (start < 0) throw new Error(`render.yaml has no service ${service}`);
    const end = lines.findIndex((line, i) => i > start && line.startsWith("    - type:"));
    const block = lines.slice(start, end < 0 ? undefined : end);
    const headers: Record<string, string> = {};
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
            const folded: string[] = [];
            while (raw === ">-" && (block[i + 1]?.search(/\S/) ?? 0) > indent)
                folded.push((block[++i] ?? "").trim());
            if (path === "/*") headers[name] = raw === ">-" ? folded.join(" ") : raw;
        }
    }
    return headers;
}

/**
 * The preview's headers. CELLWISE_PREVIEW_CONNECT_SRC adds hosts to connect-src, which the e2e
 * suite uses for its stand-in Sentry and PostHog hosts.
 */
function previewHeaders(): Record<string, string> {
    const headers = renderHeaders("cellwise-web");
    const extra = process.env["CELLWISE_PREVIEW_CONNECT_SRC"];
    const csp = headers["Content-Security-Policy"];
    if (extra && csp)
        headers["Content-Security-Policy"] = csp.replace("connect-src", `connect-src ${extra}`);
    return headers;
}

const OUTLINE_ID = "virtual:cellwise-outline";

/** The git sha errors are filed under: Render's, else the checkout's, else "dev". */
function release(): string {
    const given = process.env["SENTRY_RELEASE"] ?? process.env["RENDER_GIT_COMMIT"];
    if (given) return given;
    try {
        return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    } catch {
        return "dev";
    }
}

const RELEASE = release();

/**
 * Uploads source maps to Sentry, then deletes them from the build, only when SENTRY_AUTH_TOKEN is
 * set; the plugin reads SENTRY_ORG and SENTRY_PROJECT itself. Without it the build makes no maps.
 */
const uploadToken = process.env["SENTRY_AUTH_TOKEN"];
function sourceMaps(): Plugin[] {
    if (!uploadToken) return [];
    return sentryVitePlugin({
        authToken: uploadToken,
        release: { name: RELEASE },
        sourcemaps: { filesToDeleteAfterUpload: ["dist/**/*.map"] },
        telemetry: false,
    });
}

/**
 * The catalogue outline as a module, so the bundle lists every exercise without carrying any of
 * their bodies. Vite restarts the dev server when the content it was read from changes.
 */
function catalogOutline(): Plugin {
    return {
        name: "cellwise-outline",
        resolveId: (id) => (id === OUTLINE_ID ? `\0${OUTLINE_ID}` : null),
        load: (id) =>
            id === `\0${OUTLINE_ID}`
                ? `export default ${JSON.stringify(outlineOf(catalog()))};`
                : null,
    };
}

/** Strings of 20 characters or more from each Pro step's title, task, hints, checks and solution. */
function proStrings(): { id: string; text: string }[] {
    const out: { id: string; text: string }[] = [];
    const walk = (id: string, value: unknown): void => {
        if (typeof value === "string") {
            // Message templates such as "{cell} shows {value}." are shared with the formats.
            if (value.length >= 20 && !value.includes("{")) out.push({ id, text: value });
        } else if (Array.isArray(value)) {
            for (const v of value) walk(id, v);
        } else if (typeof value === "object" && value !== null) {
            for (const v of Object.values(value)) walk(id, v);
        }
    };
    for (const unit of catalog().units)
        for (const e of unit.exercises)
            if (e.access === "pro")
                for (const step of e.steps)
                    walk(exerciseId(unit.slug, e.slug), [
                        step.title,
                        step.task,
                        step.hints,
                        step.checks,
                        step.solution,
                    ]);
    return out;
}

/** The formats' own source, whose samples may share copy with an exercise and do ship. */
function formatSources(): string {
    const dir = new URL("../../packages/exercises/src/formats/", import.meta.url);
    return readdirSync(dir)
        .filter((f) => f.endsWith(".ts"))
        .map((f) => readFileSync(new URL(f, dir), "utf8"))
        .join("\n");
}

/** Fails the build if any Pro exercise's steps made it into the bundle. */
function proGuard(): Plugin {
    return {
        name: "cellwise-pro-guard",
        apply: "build",
        generateBundle(_, bundle) {
            const samples = formatSources();
            const strings = proStrings().filter((s) => !samples.includes(s.text));
            for (const file of Object.values(bundle)) {
                if (file.type !== "chunk") continue;
                const hit = strings.find((s) => file.code.includes(s.text));
                if (hit)
                    this.error(
                        `${file.fileName} carries ${hit.id}, a Pro exercise: "${hit.text}". ` +
                            "Pro exercises come from the API only.",
                    );
            }
        },
    };
}

export default defineConfig({
    plugins: [catalogOutline(), proGuard(), solid(), ...sourceMaps()],
    define: { "import.meta.env.VITE_CELLWISE_RELEASE": JSON.stringify(RELEASE) },
    build: { sourcemap: uploadToken ? "hidden" : false },
    // Scan every screen and format up front, so a lazily loaded one never finds a new dependency
    // mid-session and makes the dev server reload under the page.
    optimizeDeps: { entries: ["index.html", "src/**/*.tsx"] },
    server: {
        host: "127.0.0.1",
        port,
        strictPort: true,
        proxy: { "/api": api, "/health": api },
    },
    preview: { host: "127.0.0.1", port, strictPort: true, headers: previewHeaders() },
});
