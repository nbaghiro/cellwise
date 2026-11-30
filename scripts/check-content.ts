// Replays every exercise in the catalogue and fails on a broken solution, a step that lets typed
// values pass where it asks for a formula, an unreachable hint, a wrong Free or Pro flag, or an
// outline that doesn't resolve. With --export it also writes the catalogue the e2e content
// journeys play to e2e/.content/catalog.json, or to the path that follows the flag.
//
// Every passing run records a content hash per unit in node_modules/.cache. With --cached it
// replays only the units whose files changed since then; a change to anything the units share
// (the formats, the engine, the grid model, the content schema and checker, the installed
// dependencies, the Node version and the time zone) replays them all.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ContentProblem, ContentReport, ExportedUnit } from "../packages/content/src/checker";
import type { FormatRegistry } from "../packages/exercises/src/index";
import { filesUnder } from "./source-files";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FORMATS = join(REPO, "packages/exercises/src/formats");
const UNITS_REL = "packages/content/src/units";
export const EXPORT_PATH = join(REPO, "e2e/.content/catalog.json");
export const CACHE_PATH = join(REPO, "node_modules/.cache/cellwise/check-content.json");

/** What every unit depends on: a change here replays the whole catalogue. */
const SHARED_DIRS = [
    "packages/exercises/src",
    "packages/engine/src",
    "packages/grid/src/model",
    "packages/content/src",
];
const SHARED_FILES = [
    "scripts/check-content.ts",
    "scripts/source-files.ts",
    "tsconfig.base.json",
    "pnpm-lock.yaml",
    // What `pnpm install` actually installed, which can lag the lockfile.
    "node_modules/.pnpm/lock.yaml",
    "packages/exercises/package.json",
    "packages/engine/package.json",
    "packages/grid/package.json",
    "packages/content/package.json",
];
const CACHE_VERSION = 1;

/** Every format file in a folder, as a registry. */
export async function loadFormats(dir: string = FORMATS): Promise<FormatRegistry> {
    const { FormatRegistry } = await import("../packages/exercises/src/index");
    const files = readdirSync(dir).filter((f) => /^[a-z0-9-]+\.ts$/.test(f));
    const modules: Record<string, unknown> = {};
    for (const file of files)
        modules[`./formats/${file}`] = (await import(
            pathToFileURL(join(dir, file)).href
        )) as unknown;
    return FormatRegistry.fromModules(modules);
}

/** The problems as lines for the terminal, grouped by where they are. */
export function describeProblems(problems: readonly ContentProblem[]): string {
    const byWhere = new Map<string, string[]>();
    for (const p of problems) byWhere.set(p.where, [...(byWhere.get(p.where) ?? []), p.message]);
    return [...byWhere]
        .map(([where, messages]) => `  ${where}\n${messages.map((m) => `    ${m}`).join("\n")}`)
        .join("\n");
}

/** Checks the catalogue, replaying every unit or only those `replay` names. */
export async function checkContent(replay?: ReadonlySet<string>): Promise<ContentReport> {
    const [{ catalog }, { checkCatalog }] = await Promise.all([
        import("../packages/content/src/catalog"),
        import("../packages/content/src/checker"),
    ]);
    const formats = await loadFormats();
    return checkCatalog(catalog(), {
        formats: (id) => formats.get(id),
        ...(replay ? { replay: (slug: string) => replay.has(slug) } : {}),
    });
}

export function writeExport(report: ContentReport, path: string = EXPORT_PATH): void {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(report.exported, null, 4)}\n`);
}

/** One hash over the files given: their paths from `root` and their contents. */
export function hashFiles(root: string, files: readonly string[]): string {
    const hash = createHash("sha256");
    for (const file of [...files].sort()) {
        hash.update(relative(root, file));
        hash.update("\0");
        hash.update(existsSync(file) ? readFileSync(file) : "missing");
        hash.update("\0");
    }
    return hash.digest("hex");
}

const sources = (dir: string) =>
    existsSync(dir) ? [...filesUnder(dir, /\.(ts|tsx|json)$/)].filter((f) => !isTest(f)) : [];
const isTest = (file: string) => /\.test\.tsx?$/.test(file);

export interface ContentHashes {
    readonly shared: string;
    readonly units: Readonly<Record<string, string>>;
}

/** The runtime a replay depends on beyond the files: Node's version and the time zone. */
export function runtimeKey(): string {
    return `${process.version}\0${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
}

/** The hash of what every unit shares, and one per unit folder. */
export function contentHashes(root: string = REPO, runtime: string = runtimeKey()): ContentHashes {
    const files = hashFiles(root, [
        ...SHARED_DIRS.flatMap((dir) =>
            sources(join(root, dir)).filter((f) => !f.startsWith(join(root, UNITS_REL, "/"))),
        ),
        ...SHARED_FILES.map((file) => join(root, file)),
    ]);
    const shared = createHash("sha256").update(`${files}\0${runtime}`).digest("hex");
    const unitsDir = join(root, UNITS_REL);
    const units: Record<string, string> = {};
    for (const slug of readdirSync(unitsDir).sort()) {
        const files = sources(join(unitsDir, slug));
        if (files.length) units[slug] = hashFiles(root, files);
    }
    return { shared, units };
}

interface ContentCache extends ContentHashes {
    readonly version: number;
    readonly exercises: number;
    readonly exported: ContentReport["exported"];
}

function readCache(path: string): ContentCache | null {
    try {
        const cache = JSON.parse(readFileSync(path, "utf8")) as ContentCache;
        return cache.version === CACHE_VERSION ? cache : null;
    } catch {
        return null;
    }
}

/** The units a cached run must replay: all of them when the shared hash moved. */
export function unitsToReplay(now: ContentHashes, cache: ContentHashes | null): Set<string> {
    const slugs = Object.keys(now.units);
    if (cache?.shared !== now.shared) return new Set(slugs);
    return new Set(slugs.filter((slug) => cache.units[slug] !== now.units[slug]));
}

/** The replayed units in the report, with the rest taken from the last passing run. */
function merge(report: ContentReport, cache: ContentCache, order: readonly string[]) {
    const fresh = new Map(report.exported.units.map((u) => [u.slug, u]));
    const old = new Map(cache.exported.units.map((u) => [u.slug, u]));
    const units = order.flatMap((slug): ExportedUnit[] => {
        const unit = fresh.get(slug) ?? old.get(slug);
        return unit ? [unit] : [];
    });
    return { ...report, exported: { ...report.exported, units } };
}

function exportTo(args: readonly string[]): string | null {
    const at = args.indexOf("--export");
    if (at < 0) return null;
    const next = args[at + 1];
    return next && !next.startsWith("--") ? resolve(next) : EXPORT_PATH;
}

const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`;

export async function runContentCheck(args: readonly string[]): Promise<number> {
    const cached = args.includes("--cached");
    const exportPath = exportTo(args);
    const hashes = contentHashes();
    const cache = readCache(CACHE_PATH);
    const replay = cached ? unitsToReplay(hashes, cache) : null;

    if (replay?.size === 0 && cache) {
        if (exportPath) writeExport({ problems: [], ...cache }, exportPath);
        process.stdout.write(
            `No content changed since the last passing run: all ${String(cache.exercises)} ` +
                `exercises in ${String(cache.exported.units.length)} units pass.\n`,
        );
        return 0;
    }

    let report: ContentReport;
    try {
        const partial = replay && cache && replay.size < Object.keys(hashes.units).length;
        report = await checkContent(partial ? replay : undefined);
        if (partial) {
            const { catalog } = await import("../packages/content/src/catalog");
            report = merge(
                report,
                cache,
                catalog().units.map((u) => u.slug),
            );
            process.stdout.write(
                `Replayed ${plural(replay.size, "unit", "units")} that changed.\n`,
            );
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write(`Content check failed: the catalogue doesn't load.\n${message}\n`);
        return 1;
    }
    const units = report.exported.units.length;
    if (report.problems.length) {
        const count = report.problems.length;
        process.stderr.write(
            `Content check failed with ${String(count)} ${count === 1 ? "problem" : "problems"}:\n` +
                `${describeProblems(report.problems)}\n`,
        );
        return 1;
    }
    const record: ContentCache = {
        version: CACHE_VERSION,
        ...hashes,
        exercises: report.exercises,
        exported: report.exported,
    };
    mkdirSync(dirname(CACHE_PATH), { recursive: true });
    writeFileSync(CACHE_PATH, JSON.stringify(record));
    if (exportPath) {
        writeExport(report, exportPath);
        process.stdout.write(`Wrote the catalogue to ${exportPath}.\n`);
    }
    process.stdout.write(
        `All ${String(report.exercises)} exercises in ${String(units)} units pass their checks.\n`,
    );
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = await runContentCheck(process.argv.slice(2));
}
