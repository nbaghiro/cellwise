// What `pnpm e2e`, `pnpm e2e:surface` and `pnpm e2e:changed` share: exporting the catalogue the
// content journeys play, running Playwright in the e2e workspace, and narrowing a run to surfaces.

import { spawn, spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runContentCheck } from "./check-content";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Projects a surface run uses by default: Chromium on the dev servers, and the API. */
export const DEFAULT_PROJECTS = ["web", "site", "api", "cross"] as const;

/** Every project that runs in Chromium, for surfaces the default projects don't cover. */
export const CHROMIUM_PROJECTS = [
    ...DEFAULT_PROJECTS,
    "content",
    "web-mobile",
    "site-mobile",
    "web-build",
    "site-build",
    "visual",
] as const;

/** pnpm passes a `--` through when one is typed; Playwright would ignore the flags after it. */
export const cleanArgs = (args: readonly string[]): string[] => args.filter((a) => a !== "--");

/** Checks the content (only what changed since the last pass) and exports it for the suite. */
export async function exportContent(): Promise<boolean> {
    return (await runContentCheck(["--cached", "--export"])) === 0;
}

/** A --grep pattern matching the journeys of these surfaces: titles start with `ID-01`. */
export function surfaceGrep(ids: readonly string[]): string {
    const escaped = ids.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return `(^|\\s)(${escaped.join("|")})-\\d{2}(\\s|$)`;
}

/** The env for a run that forces these surfaces on, on top of any CELLWISE_E2E_FORCE already set. */
export function forcedEnv(ids: readonly string[]): NodeJS.ProcessEnv {
    const already = (process.env["CELLWISE_E2E_FORCE"] ?? "").split(",").filter(Boolean);
    const force = [...new Set([...already, ...ids])].join(",");
    return force ? { ...process.env, CELLWISE_E2E_FORCE: force } : { ...process.env };
}

/**
 * Surface and changed runs retry a failed test once, so a timing blip on a busy machine shows as
 * flaky rather than failed. The full `pnpm e2e` doesn't retry. A later --retries flag wins.
 */
export const RETRY = "--retries=1";

const PLAYWRIGHT = ["--filter", "@cellwise/e2e", "exec", "playwright", "test"];

const PLAYWRIGHT_CLI = join(REPO, "e2e/node_modules/@playwright/test/cli.js");

const FORWARDED = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

/**
 * Runs Playwright in the e2e workspace with the terminal attached. Resolves to its exit code.
 * Playwright runs as a direct child in its own process group, and any signal to this process
 * reaches it once, as SIGINT, the signal it stops its workers and servers on. So they stop before
 * this process exits and frees the full-suite lock.
 */
export function playwright(args: readonly string[], env = process.env): Promise<number> {
    return new Promise((done) => {
        const child = spawn(process.execPath, [PLAYWRIGHT_CLI, "test", ...args], {
            cwd: join(REPO, "e2e"),
            env,
            stdio: "inherit",
            detached: true,
        });
        const forward = () => {
            child.kill("SIGINT");
        };
        for (const signal of FORWARDED) process.on(signal, forward);
        child.on("exit", (code, signal) => {
            for (const s of FORWARDED) process.off(s, forward);
            done(code ?? (signal ? 1 : 0));
        });
    });
}

interface ListedSuite {
    readonly specs?: readonly { readonly tests?: readonly { readonly projectName: string }[] }[];
    readonly suites?: readonly ListedSuite[];
}

function projectsIn(suite: ListedSuite, into: Set<string>): Set<string> {
    for (const spec of suite.specs ?? []) for (const t of spec.tests ?? []) into.add(t.projectName);
    for (const child of suite.suites ?? []) projectsIn(child, into);
    return into;
}

/** The projects that hold a journey matching the pattern, from `playwright test --list`. */
export function projectsMatching(grep: string): Set<string> {
    const listed = spawnSync("pnpm", [...PLAYWRIGHT, "--list", "--reporter=json", "--grep", grep], {
        cwd: REPO,
        encoding: "utf8",
        maxBuffer: 256 * 1024 * 1024,
    });
    if (listed.status !== 0) {
        process.stderr.write(listed.stderr);
        throw new Error("playwright test --list failed");
    }
    const json = listed.stdout.slice(listed.stdout.indexOf("{"));
    const report = JSON.parse(json) as { suites?: readonly ListedSuite[] };
    return projectsIn({ suites: report.suites ?? [] }, new Set());
}

/** The projects to run: the default Chromium ones that hold a journey, or every one with --all-browsers. */
export function chooseProjects(matching: ReadonlySet<string>, allBrowsers: boolean): string[] {
    if (allBrowsers) return [...matching].sort();
    const pick = (names: readonly string[]) => names.filter((name) => matching.has(name));
    const preferred = pick(DEFAULT_PROJECTS);
    return preferred.length ? preferred : pick(CHROMIUM_PROJECTS);
}

export interface SurfaceRun {
    /** Surfaces whose journeys run. */
    readonly ids: readonly string[];
    /** Surfaces to run even while pending in e2e/src/surfaces.ts. */
    readonly force: readonly string[];
    readonly allBrowsers: boolean;
    /** Flags passed on to Playwright, such as --headed or --workers=2. */
    readonly extra: readonly string[];
}

/** Runs the journeys of some surfaces, in the projects that hold them. */
export async function runSurfaces(run: SurfaceRun): Promise<number> {
    const grep = surfaceGrep(run.ids);
    const matching = projectsMatching(grep);
    const projects = chooseProjects(matching, run.allBrowsers);
    if (!projects.length) {
        process.stderr.write(`No journeys found for ${run.ids.join(", ")}.\n`);
        return 1;
    }
    if (!(await exportContent())) return 1;
    const skipped = [...matching].filter((name) => !projects.includes(name)).sort();
    process.stdout.write(
        `Running ${run.ids.join(", ")} in ${projects.join(", ")}` +
            (skipped.length
                ? ` (not ${skipped.join(", ")}; add --all-browsers for those).\n`
                : ".\n"),
    );
    const args = [...projects.map((p) => `--project=${p}`), "--grep", grep, RETRY, ...run.extra];
    return playwright(args, forcedEnv(run.force));
}
