// pnpm e2e:surface <ID...> [--all-browsers] [playwright flags]
//
// Runs only the journeys of the surfaces named, forced on even while pending in
// e2e/src/surfaces.ts. By default it runs them in the Chromium projects that hold them (web, site,
// api and cross; the build, phone and visual projects only for a surface none of those cover).
// --all-browsers adds every other project that holds one, such as WebKit, Firefox and the tablet.

import { pathToFileURL } from "node:url";
import { isSurfaceId } from "../e2e/src/surfaces";
import { cleanArgs, runSurfaces } from "./e2e-run";

export interface SurfaceArgs {
    readonly ids: string[];
    readonly unknown: string[];
    readonly allBrowsers: boolean;
    readonly extra: string[];
}

export function parseSurfaceArgs(args: readonly string[]): SurfaceArgs {
    const ids: string[] = [];
    const unknown: string[] = [];
    const extra: string[] = [];
    let allBrowsers = false;
    for (const arg of cleanArgs(args)) {
        if (arg === "--all-browsers") allBrowsers = true;
        else if (arg.startsWith("-")) extra.push(arg);
        else {
            for (const part of arg.split(",").filter(Boolean)) {
                const id = part.toUpperCase();
                (isSurfaceId(id) ? ids : unknown).push(id);
            }
        }
    }
    return { ids: [...new Set(ids)], unknown, allBrowsers, extra };
}

async function main(args: readonly string[]): Promise<number> {
    const parsed = parseSurfaceArgs(args);
    if (parsed.unknown.length) {
        process.stderr.write(
            `Not a surface in e2e/src/surfaces.ts: ${parsed.unknown.join(", ")}.\n`,
        );
        return 1;
    }
    if (!parsed.ids.length) {
        process.stderr.write(
            "Usage: pnpm e2e:surface <ID...> [--all-browsers] [playwright flags]\n",
        );
        return 1;
    }
    return runSurfaces({
        ids: parsed.ids,
        force: parsed.ids,
        allBrowsers: parsed.allBrowsers,
        extra: parsed.extra,
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = await main(process.argv.slice(2));
}
