// pnpm e2e:changed [--base <ref>] [--all-browsers] [playwright flags]
//
// Runs the journeys the changes on this branch can affect, in Chromium. The changes are the files
// that differ from the base, committed or not, plus untracked files, with both sides of a rename.
// The base defaults to the merge base with origin/main, or with main when there is no origin/main
// and that merge base is older than HEAD; with neither, the whole suite runs. Each file maps to
// surfaces by where it lives, first match wins:
//
//   e2e/tests/**/*.spec.ts       the surfaces whose journeys that spec holds, forced on
//   apps/web/src/auth            account surfaces
//   apps/web/src/shell           the shell, routes, not found, phone, loading, app to site
//   apps/web/src/dev             the grid and format harnesses: grid and format surfaces
//   apps/web (anything else)     every surface the web app serves
//   apps/api, packages/db        API, account, billing and cross surfaces
//   apps/site                    site and cross surfaces
//   packages/badges              app and site surfaces
//   unit tests, docs, design references, CI, hooks and the check scripts: nothing
//
// A change to a package everything shares (engine, grid, exercises, content, contract, brand), to
// the e2e support code or config, or to a file no rule knows, runs the whole suite in the default
// Chromium projects instead. Only web folders nothing in the app imports but app.tsx, which routes
// to them, get a narrow mapping; account, billing, player and screens are imported across the app,
// so a change there runs every web surface. Mapped surfaces run only once live in
// e2e/src/surfaces.ts; surfaces from a changed spec run forced, since that spec is likely the work
// in progress.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { SURFACES, surfaceIds } from "../e2e/src/surfaces";
import type { Area, SurfaceId } from "../e2e/src/surfaces";
import { specTests, surfaceOf } from "./check-e2e-journeys";
import {
    cleanArgs,
    DEFAULT_PROJECTS,
    exportContent,
    playwright,
    REPO,
    RETRY,
    runSurfaces,
} from "./e2e-run";

interface Target {
    readonly areas?: readonly Area[];
    readonly ids?: readonly SurfaceId[];
}

const WEB_AREAS: readonly Area[] = [
    "app",
    "format",
    "grid",
    "account",
    "billing",
    "content",
    "a11y",
    "obs",
    "cross",
];

/** Paths whose changes can reach every journey. */
const SHARED = [
    /^packages\/(engine|grid|exercises|content|contract|brand)\//,
    /^e2e\/(src\/|[^/]+$)/,
    /^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig\.base\.json|turbo\.json)$/,
    /^scripts\/(check-content|e2e[^/]*)\.ts$/,
];

/** Files no journey reads, wherever they are. */
const NEVER = [/\.test\.tsx?$/, /\.md$/, /-snapshots\//];

/** Paths outside the shared ones that no journey reads. */
const IGNORED = [
    /^\.(docs|scratchpad|github|githooks)\//,
    /^scripts\//,
    /^(\.[^/]+|eslint\.config\.js|boundaries\.json|vitest\.config\.ts|local\.yaml)$/,
    /^docker-compose\.yml$/,
];

/** apps/web/src folders that only app.tsx imports, with the surfaces a change in them reaches. */
export const LEAF_WEB_FOLDERS: Readonly<Record<string, Target>> = {
    auth: { areas: ["account"], ids: ["APP-PROGRESS"] },
    shell: {
        ids: [
            "APP-SHELL",
            "APP-ROUTES",
            "APP-NOTFOUND",
            "APP-PHONE",
            "APP-LOADING",
            "A11Y-SHELL",
            "X-APP-TO-SITE",
        ],
    },
    dev: { areas: ["grid", "format"], ids: ["X-HARNESS"] },
};

const RULES: readonly [RegExp, Target][] = [
    ...Object.entries(LEAF_WEB_FOLDERS).map(([folder, target]): [RegExp, Target] => [
        new RegExp(`^apps/web/src/${folder}/`),
        target,
    ]),
    [/^apps\/web\//, { areas: WEB_AREAS }],
    [/^(apps\/api|packages\/db)\//, { areas: ["api", "account", "billing", "cross"] }],
    [/^apps\/site\//, { areas: ["site", "cross"] }],
    [/^packages\/badges\//, { areas: ["app", "site"] }],
];

export interface ChangedPlan {
    /** True when the whole default Chromium suite must run. */
    readonly all: boolean;
    /** Live surfaces the changes reach. */
    readonly ids: SurfaceId[];
    /** Surfaces from changed specs, run even while pending. */
    readonly force: SurfaceId[];
    /** The file that made the plan fall back to the whole suite. */
    readonly reason?: string;
}

const isId = (id: string): id is SurfaceId => Object.hasOwn(SURFACES, id);

/** Maps changed files to the surfaces they reach. `readSpec` reads a spec by repo path. */
export function planFor(files: readonly string[], readSpec: (file: string) => string): ChangedPlan {
    const ids = new Set<SurfaceId>();
    const force = new Set<SurfaceId>();
    for (const file of files) {
        if (/^e2e\/tests\/.*\.spec\.ts$/.test(file)) {
            let text: string;
            try {
                text = readSpec(file);
            } catch {
                continue;
            }
            for (const test of specTests(file, text)) {
                const id = test.id ? surfaceOf(test.id) : "";
                if (isId(id)) force.add(id);
            }
            continue;
        }
        if (NEVER.some((pattern) => pattern.test(file))) continue;
        if (SHARED.some((pattern) => pattern.test(file)))
            return { all: true, ids: [], force: [], reason: file };
        if (IGNORED.some((pattern) => pattern.test(file))) continue;
        const target = RULES.find(([pattern]) => pattern.test(file))?.[1];
        if (!target) return { all: true, ids: [], force: [], reason: file };
        for (const id of surfaceIds) {
            const surface = SURFACES[id];
            const reached =
                (target.ids?.includes(id) ?? false) ||
                (target.areas?.includes(surface.area) ?? false);
            if (reached && surface.live) ids.add(id);
        }
    }
    for (const id of force) ids.add(id);
    return { all: false, ids: [...ids].sort(), force: [...force].sort() };
}

const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: REPO, encoding: "utf8" }).split("\n").filter(Boolean);

function mergeBase(ref: string): string | undefined {
    try {
        return execFileSync("git", ["merge-base", "HEAD", ref], {
            cwd: REPO,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
    } catch {
        return undefined;
    }
}

/**
 * The merge base with origin/main, which counts commits not pushed yet. Without origin/main, the
 * merge base with main, unless that is HEAD itself, as on main, where it would hide local commits.
 */
function defaultBase(): string | undefined {
    const remote = mergeBase("origin/main");
    if (remote) return remote;
    const local = mergeBase("main");
    return local && local !== git("rev-parse", "HEAD")[0] ? local : undefined;
}

/** Files that differ from the base, committed or not, and untracked files. */
export function changedFiles(base: string): string[] {
    // Both sides of a rename, so moving a file out of a shared package counts.
    const changed = git("diff", "--name-only", "--no-renames", base);
    const untracked = git("ls-files", "--others", "--exclude-standard");
    return [...new Set([...changed, ...untracked])].sort();
}

async function main(args: readonly string[]): Promise<number> {
    const flags = cleanArgs(args);
    const at = flags.indexOf("--base");
    const base = at >= 0 ? flags[at + 1] : undefined;
    if (at >= 0 && !base) {
        process.stderr.write("--base needs a ref.\n");
        return 1;
    }
    const rest = flags.filter((_, i) => at < 0 || (i !== at && i !== at + 1));
    const allBrowsers = rest.includes("--all-browsers");
    const extra = rest.filter((arg) => arg !== "--all-browsers");

    const wholeSuite = async (why: string) => {
        process.stdout.write(
            `${why}, so the whole suite runs in ${DEFAULT_PROJECTS.join(", ")}.\n`,
        );
        if (!(await exportContent())) return 1;
        return playwright([...DEFAULT_PROJECTS.map((p) => `--project=${p}`), RETRY, ...extra]);
    };
    const ref = base ?? defaultBase();
    if (!ref) return wholeSuite("Neither origin/main nor main gives a base older than HEAD");
    const files = changedFiles(ref);
    if (!files.length) {
        process.stdout.write(`Nothing changed against ${ref}.\n`);
        return 0;
    }
    const plan = planFor(files, (file) => readFileSync(join(REPO, file), "utf8"));
    if (plan.all) return wholeSuite(`${plan.reason ?? "A shared file"} changed`);
    if (!plan.ids.length) {
        process.stdout.write(
            `None of the ${String(files.length)} changed files reach a journey.\n`,
        );
        return 0;
    }
    return runSurfaces({ ids: plan.ids, force: plan.force, allBrowsers, extra });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = await main(process.argv.slice(2));
}
