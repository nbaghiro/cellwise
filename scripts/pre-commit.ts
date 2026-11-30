// The pre-commit hook: the checks a commit can break, scoped to the staged files. Prettier runs
// on the staged files; the cheap repo guards run whole; ESLint, typecheck and unit tests run for
// the workspaces the staged files touch and every workspace that depends on them (turbo's
// `...<workspace>` filter); the content check replays only what changed since its last pass. A
// staged file that configures every workspace runs the full `pnpm check` instead, as CI does.

import { spawn, execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO } from "./e2e-run";

interface Workspace {
    readonly name: string;
    readonly dir: string;
}

const WORKSPACES: readonly Workspace[] = [
    "apps/web",
    "apps/api",
    "apps/site",
    "packages/engine",
    "packages/grid",
    "packages/exercises",
    "packages/content",
    "packages/badges",
    "packages/brand",
    "packages/contract",
    "packages/db",
    "e2e",
].map((dir) => {
    const json = JSON.parse(readFileSync(join(REPO, dir, "package.json"), "utf8")) as {
        name: string;
    };
    return { name: json.name, dir };
});

/** Root files that change how every workspace is built, linted, formatted or tested. */
const GLOBAL_INPUTS = [
    /^(tsconfig(\.base)?\.json|package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|turbo\.json)$/,
    /^(eslint\.config\.js|boundaries\.json|vitest\.config\.ts|\.nvmrc)$/,
    /^\.prettier(rc[^/]*|ignore)$/,
];

/** Files outside the workspaces that the root scripts and their tests read. */
const ROOT_READS = [/^scripts\//, /^\.docs\/e2e-surfaces\.md$/, /^docker-compose\.yml$/];

const LINTED = /\.(ts|tsx|mts|cts|js|mjs|cjs|astro)$/;

export interface Scope {
    /** Workspaces holding a staged file. */
    readonly workspaces: Workspace[];
    /** True when the root scripts need their lint, typecheck and tests. */
    readonly root: boolean;
}

/** The first staged file that configures every workspace, if any. */
export function globalInput(files: readonly string[]): string | undefined {
    return files.find((f) => GLOBAL_INPUTS.some((r) => r.test(f)));
}

// The root tests read files across the workspaces and take seconds, so any workspace runs them.
export function scopeOf(files: readonly string[]): Scope {
    const touched = WORKSPACES.filter((w) => files.some((f) => f.startsWith(`${w.dir}/`)));
    const root = touched.length > 0 || files.some((f) => ROOT_READS.some((r) => r.test(f)));
    return { workspaces: touched, root };
}

interface Task {
    readonly name: string;
    readonly command: string;
    readonly args: readonly string[];
}

interface Result {
    readonly task: Task;
    readonly code: number;
    readonly output: string;
    readonly seconds: number;
}

function run(task: Task): Promise<Result> {
    const started = Date.now();
    return new Promise((done) => {
        const child = spawn(task.command, task.args, {
            cwd: REPO,
            env: { ...process.env, FORCE_COLOR: "1" },
        });
        let output = "";
        child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
        child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
        child.on("close", (code) => {
            done({ task, code: code ?? 1, output, seconds: (Date.now() - started) / 1000 });
        });
    });
}

const tsx = (name: string, script: string, ...args: string[]): Task => ({
    name,
    command: "pnpm",
    args: ["exec", "tsx", script, ...args],
});

/** Workspaces affected by the staged files, as turbo resolves `...<workspace>`. */
function affected(workspaces: readonly Workspace[]): Workspace[] {
    if (!workspaces.length) return [];
    const filters = workspaces.map((w) => `--filter=...${w.name}`);
    const listed = execFileSync("pnpm", ["exec", "turbo", "ls", ...filters, "--output=json"], {
        stdio: ["ignore", "pipe", "ignore"],
        cwd: REPO,
        encoding: "utf8",
    });
    const json = JSON.parse(listed.slice(listed.indexOf("{"))) as {
        packages: { items: { name: string }[] };
    };
    const names = new Set(json.packages.items.map((p) => p.name));
    return WORKSPACES.filter((w) => names.has(w.name));
}

/**
 * The checks for a commit. `present` holds the staged files still on disk, which Prettier checks.
 * ESLint covers every file in the affected workspaces, since its typed rules read imported types.
 */
export function tasksFor(present: readonly string[], reach: readonly Workspace[], root: boolean) {
    const tasks: Task[] = [];
    if (present.length)
        tasks.push({
            name: "format",
            command: "pnpm",
            args: ["exec", "prettier", "--check", "--ignore-unknown", ...present],
        });
    tasks.push(
        tsx("check:suppressions", "scripts/check-suppressions.ts"),
        tsx("check:boundaries", "scripts/check-boundaries.ts"),
        tsx("check:ports", "scripts/check-ports.ts"),
        tsx("check:journeys", "scripts/check-e2e-journeys.ts"),
        tsx("check:content", "scripts/check-content.ts", "--cached"),
    );
    const dirs = [...reach.map((w) => w.dir), ...(root ? ["scripts"] : [])];
    const loose = present.filter((f) => LINTED.test(f) && !dirs.some((d) => f.startsWith(`${d}/`)));
    const targets = [...dirs, ...loose];
    if (targets.length) {
        const lint = [
            "exec",
            "eslint",
            "--max-warnings",
            "0",
            "--report-unused-disable-directives",
            "--no-warn-ignored",
            ...targets,
        ];
        // The site's lint and typecheck read the types `astro sync` generates.
        const site = targets.some((t) => t === "apps/site" || t.startsWith("apps/site/"));
        tasks.push(
            site
                ? {
                      name: "lint",
                      command: "sh",
                      args: ["-c", `pnpm --filter @cellwise/site sync && pnpm ${quote(lint)}`],
                  }
                : { name: "lint", command: "pnpm", args: lint },
        );
    }
    if (reach.length) {
        tasks.push({
            name: "typecheck",
            command: "pnpm",
            args: ["exec", "turbo", "run", "typecheck", ...reach.map((w) => `--filter=${w.name}`)],
        });
    }
    if (root)
        tasks.push({
            name: "typecheck scripts",
            command: "pnpm",
            args: ["exec", "tsc", "--noEmit"],
        });
    const testDirs = [...reach.map((w) => `${w.dir}/`), ...(root ? ["scripts/"] : [])];
    const withTests = testDirs.filter((dir) => dir !== "e2e/");
    if (withTests.length)
        tasks.push({
            name: "unit tests",
            command: "pnpm",
            args: ["exec", "vitest", "run", ...withTests],
        });
    return tasks;
}

const quote = (args: readonly string[]) =>
    args.map((a) => `'${a.replace(/'/g, "'\\''")}'`).join(" ");

async function main(): Promise<number> {
    // Every path the commit touches: deletions too, and both sides of a rename.
    const files = execFileSync("git", ["diff", "--cached", "--name-only", "--no-renames", "-z"], {
        cwd: REPO,
        encoding: "utf8",
    })
        .split("\0")
        .filter(Boolean);
    if (!files.length) return 0;

    const global = globalInput(files);
    let tasks: Task[];
    if (global) {
        process.stdout.write(`${global} affects every workspace, so the full pnpm check runs.\n`);
        tasks = [{ name: "pnpm check", command: "pnpm", args: ["check"] }];
    } else {
        const scope = scopeOf(files);
        const reach = affected(scope.workspaces);
        const names = [
            ...reach.map((w) => w.name.replace("@cellwise/", "")),
            ...(scope.root ? ["scripts"] : []),
        ];
        process.stdout.write(
            `Checking ${String(files.length)} staged ${files.length === 1 ? "file" : "files"}.` +
                (names.length ? ` Lint, typecheck and unit tests for ${names.join(", ")}.` : "") +
                "\n",
        );
        const present = files.filter((f) => existsSync(join(REPO, f)));
        tasks = tasksFor(present, reach, scope.root);
    }
    const started = Date.now();
    const results = await Promise.all(
        tasks.map(async (task) => {
            const result = await run(task);
            const mark = result.code === 0 ? "ok  " : "FAIL";
            process.stdout.write(`${mark} ${task.name} (${result.seconds.toFixed(1)}s)\n`);
            return result;
        }),
    );
    const failed = results.filter((r) => r.code !== 0);
    for (const result of failed)
        process.stdout.write(`\n--- ${result.task.name}\n${result.output}`);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    if (failed.length) {
        process.stdout.write(
            `\nThe commit is blocked: ${failed.map((r) => r.task.name).join(", ")} failed. ` +
                "Run pnpm format to fix formatting.\n",
        );
        return 1;
    }
    process.stdout.write(`Pre-commit checks passed in ${seconds}s. CI runs the full pnpm check.\n`);
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = await main();
}
