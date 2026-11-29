// The pre-commit hook: the checks a commit can break, scoped to the staged files. Prettier and
// ESLint run on the staged files; the cheap repo guards run whole; typecheck and unit tests run
// for the workspaces the staged files touch and every workspace that depends on them (turbo's
// `...<workspace>` filter); the content check replays only what changed since its last pass.
// `pnpm check` stays the full run, and CI runs it on every push.

import { spawn, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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

/** Files the root scripts and their tests import or read, outside scripts/ itself. */
const ROOT_READS = [
    /^packages\/(content|exercises|engine|grid|db|brand)\//,
    /^e2e\//,
    /^apps\/web\/src\/(dev\/)?testids\.ts$/,
    /^apps\/site\/src\/(testids\.ts|pages\/)/,
    /^\.docs\/e2e-surfaces\.md$/,
    /^(boundaries\.json|tsconfig(\.base)?\.json|package\.json|vitest\.config\.ts)$/,
];

const LINTED = /\.(ts|tsx|mts|cts|js|mjs|cjs|astro)$/;

export interface Scope {
    /** Workspaces holding a staged file. */
    readonly workspaces: Workspace[];
    /** True when the root scripts need their typecheck and tests. */
    readonly root: boolean;
}

export function scopeOf(files: readonly string[]): Scope {
    const touched = WORKSPACES.filter((w) => files.some((f) => f.startsWith(`${w.dir}/`)));
    const root = files.some((f) => f.startsWith("scripts/") || ROOT_READS.some((r) => r.test(f)));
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

export function tasksFor(files: readonly string[], reach: readonly Workspace[], root: boolean) {
    const tasks: Task[] = [
        {
            name: "format",
            command: "pnpm",
            args: ["exec", "prettier", "--check", "--ignore-unknown", ...files],
        },
        tsx("check:suppressions", "scripts/check-suppressions.ts"),
        tsx("check:boundaries", "scripts/check-boundaries.ts"),
        tsx("check:ports", "scripts/check-ports.ts"),
        tsx("check:journeys", "scripts/check-e2e-journeys.ts"),
        tsx("check:content", "scripts/check-content.ts", "--cached"),
    ];
    const linted = files.filter((f) => LINTED.test(f));
    if (linted.length) {
        const lint = [
            "exec",
            "eslint",
            "--max-warnings",
            "0",
            "--report-unused-disable-directives",
            "--no-warn-ignored",
            ...linted,
        ];
        // The site's lint and typecheck read the types `astro sync` generates.
        const site = linted.some((f) => f.startsWith("apps/site/"));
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
    const files = execFileSync(
        "git",
        ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
        { cwd: REPO, encoding: "utf8" },
    )
        .split("\0")
        .filter(Boolean);
    if (!files.length) return 0;

    const scope = scopeOf(files);
    const reach = affected(scope.workspaces);
    const names = reach.map((w) => w.name.replace("@cellwise/", ""));
    process.stdout.write(
        `Checking ${String(files.length)} staged ${files.length === 1 ? "file" : "files"}` +
            (names.length ? `; typecheck and tests for ${names.join(", ")}` : "") +
            (scope.root ? `${names.length ? "," : ";"} and the root scripts` : "") +
            ".\n",
    );
    const started = Date.now();
    const results = await Promise.all(
        tasksFor(files, reach, scope.root).map(async (task) => {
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
