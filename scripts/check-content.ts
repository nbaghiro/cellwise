// Replays every exercise in the catalogue and fails on a broken solution, a step that lets typed
// values pass where it asks for a formula, an unreachable hint, a wrong Free or Pro flag, or an
// outline that doesn't resolve. With --export it also writes the catalogue the e2e content
// journeys play to e2e/.content/catalog.json, or to the path that follows the flag.

import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { catalog } from "../packages/content/src/catalog";
import { checkCatalog } from "../packages/content/src/checker";
import type { ContentProblem, ContentReport } from "../packages/content/src/checker";
import { FormatRegistry } from "../packages/exercises/src/index";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FORMATS = join(REPO, "packages/exercises/src/formats");
export const EXPORT_PATH = join(REPO, "e2e/.content/catalog.json");

/** Every format file in a folder, as a registry. */
export async function loadFormats(dir: string = FORMATS): Promise<FormatRegistry> {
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

export async function checkContent(): Promise<ContentReport> {
    const formats = await loadFormats();
    return checkCatalog(catalog(), { formats: (id) => formats.get(id) });
}

export function writeExport(report: ContentReport, path: string = EXPORT_PATH): void {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(report.exported, null, 4)}\n`);
}

async function main(args: readonly string[]): Promise<number> {
    let report: ContentReport;
    try {
        report = await checkContent();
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
    const at = args.indexOf("--export");
    if (at >= 0) {
        const next = args[at + 1];
        const path = next && !next.startsWith("--") ? resolve(next) : EXPORT_PATH;
        writeExport(report, path);
        process.stdout.write(`Wrote the catalogue to ${path}.\n`);
    }
    process.stdout.write(
        `All ${String(report.exercises)} exercises in ${String(units)} units pass their checks.\n`,
    );
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = await main(process.argv.slice(2));
}
