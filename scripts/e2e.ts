// pnpm e2e [playwright flags]
//
// Exports the content the journeys play, then runs Playwright. A run of the whole suite (no
// --project, --grep or file filter) waits for the machine-wide lock in scripts/e2e-lock.ts
// first, so two checkouts never run it at the same time. Narrower runs don't take the lock.

import { pathToFileURL } from "node:url";
import { acquireFullSuiteLock } from "./e2e-lock";
import { cleanArgs, exportContent, playwright } from "./e2e-run";

const NARROWING = [
    /^--project(=|$)/,
    /^-p$/,
    /^--grep(=|$)/,
    /^-g$/,
    /^--last-failed$/,
    /^--only-changed(=|$)/,
    /^--list$/,
];

/** Flags that take their value as the next argument when written without `=`. */
const TAKES_VALUE = new Set([
    "--workers",
    "-j",
    "--retries",
    "--reporter",
    "--timeout",
    "--global-timeout",
    "--repeat-each",
    "--max-failures",
    "--output",
    "--shard",
    "--trace",
    "--config",
    "-c",
    "--update-snapshots",
    "-u",
]);

/** True when these flags run the whole suite rather than some projects, journeys or files. */
export function isFullRun(args: readonly string[]): boolean {
    const flags = cleanArgs(args);
    return !flags.some((arg, i) => {
        if (NARROWING.some((flag) => flag.test(arg))) return true;
        // Anything else that isn't a flag or a flag's value filters by file.
        const previous = flags[i - 1] ?? "";
        return !arg.startsWith("-") && !TAKES_VALUE.has(previous);
    });
}

async function main(args: readonly string[]): Promise<number> {
    const flags = cleanArgs(args);
    if (!(await exportContent())) return 1;
    if (isFullRun(flags)) await acquireFullSuiteLock();
    return playwright(flags);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = await main(process.argv.slice(2));
}
