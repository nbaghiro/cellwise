// The server re-check: replays the learner's final sheet against the exercise's checks before a
// completion counts. Built and tested, but off unless CELLWISE_RECHECK=1, since the player already
// checks every step and the app doesn't send sheets yet. Under stand-ins one request can turn it
// on with X-Cellwise-Test-Recheck: on.
import type { ExerciseEntry } from "@cellwise/content";
import { createSheet, runChecks, splitRef } from "@cellwise/exercises";
import type { ExerciseSheet, SheetSpec } from "@cellwise/exercises";
import type { Context } from "hono";
import { z } from "zod";
import type { AccountDeps } from "./auth";

const CELL = /^(?:(?:'[^']+'|[A-Za-z0-9_ ]+)!)?[A-Za-z]{1,3}[0-9]{1,7}$/;

/** At most this many cells in a submitted sheet. */
export const MAX_SHEET_CELLS = 2000;

/** The cells a learner wrote, by address ("D2" or "Sheet2!D2"), as typed. */
export const SubmittedSheet = z
    .record(z.string().regex(CELL), z.union([z.string().max(2000), z.number()]))
    .refine((cells) => Object.keys(cells).length <= MAX_SHEET_CELLS, {
        error: `At most ${String(MAX_SHEET_CELLS)} cells.`,
    });
export type SubmittedSheet = z.infer<typeof SubmittedSheet>;

export const recheckFromEnv = (env: Record<string, string | undefined>): boolean =>
    env["CELLWISE_RECHECK"] === "1";

export function recheckOn(c: Context, deps: AccountDeps): boolean {
    if (deps.recheck) return true;
    return deps.config.standIns && c.req.header("X-Cellwise-Test-Recheck") === "on";
}

function lockedCells(sheet: ExerciseSheet): Set<string> {
    const out = new Set<string>();
    for (const entry of sheet.spec.locked ?? []) {
        const resolved = sheet.resolve(entry);
        for (const addr of resolved.addrs) out.add(`${resolved.sheet}!${addr}`);
    }
    return out;
}

/**
 * True when the submitted cells pass every check of the steps that build the final sheet: the last
 * step with a fresh workbook and the steps after it that keep it. Writing a locked cell fails.
 */
export function recheck(entry: ExerciseEntry, cells: SubmittedSheet, now?: Date): boolean {
    const steps = entry.steps;
    let start = steps.length - 1;
    while (start > 0 && steps[start]?.sheet === "keep") start -= 1;
    const own = steps[start]?.sheet;
    const spec: SheetSpec | undefined = own && own !== "keep" ? own : entry.sheet;
    if (!spec) return true;
    const sheet = createSheet(spec, now ? { now } : {});
    const initial = sheet.clone();
    const locked = lockedCells(sheet);
    for (const [ref, value] of Object.entries(cells)) {
        const { sheet: on, range } = splitRef(ref);
        const page = on ?? sheet.firstSheet;
        const addr = range.toUpperCase();
        if (!sheet.sheets().includes(page) || locked.has(`${page}!${addr}`)) return false;
        sheet.setInput(page, addr, String(value));
    }
    return steps
        .slice(start)
        .every((step) => !step.checks?.length || runChecks(step.checks, sheet, { initial }).ok);
}
