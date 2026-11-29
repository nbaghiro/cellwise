// The browser storage contract (the account's outbox, the keyboard, interface choices, run bests and
// drill history), and the progress personas the suite seeds into a test account.

import type { Os } from "./keys";

export const STORAGE = {
    /** A signed-in account's writes that haven't reached the API yet, under its id. */
    outbox: "cellwise.outbox.v1",
    settings: "cellwise.settings.v1",
    /** Interface choices that only matter in this browser, such as the step strip. */
    ui: "cellwise.ui.v1",
    /** Personal bests on task runs. */
    runs: "cellwise.runs.v1",
    /** Shortcut drill history, for weakest-first ordering. */
    drill: "cellwise.drill.v1",
    /** A fixed random seed. Read by dev and test builds only. */
    seed: "cellwise.e2e.seed",
} as const;

/** Where an older build kept signed-out progress. Nothing reads or writes it now. */
export const LEGACY_PROGRESS = "cellwise.progress.v1";

export interface Completion {
    /** ISO date of the first finish: the postmark date. */
    finishedAt: string;
}

/** Progress in the outbox's shape, which the personas are built in and seeded from. */
export interface LocalProgress {
    version: 1;
    /** Exercise id to ISO start time, for exercises opened and not yet finished. */
    started: Record<string, string>;
    /** Exercise id to its first completion. */
    done: Record<string, Completion>;
}

export interface LocalSettings {
    version: 1;
    keyboard: Os;
}

export interface LocalUi {
    version: 1;
    stepStrip: "open" | "closed";
}

export interface LocalRuns {
    version: 1;
    /** Exercise id to the fastest finish in seconds. */
    best: Record<string, number>;
}

export interface LocalDrill {
    version: 1;
    /** Shortcut id to how often it was asked and missed, and when it was last asked. */
    keys: Record<string, { seen: number; missed: number; lastAt: string }>;
}

/** The outline a persona is built from: unit slugs in catalogue order with their exercise ids. */
export interface CatalogOutline {
    units: readonly { slug: string; exercises: readonly string[] }[];
}

/**
 * fresh: nothing started or earned. midway: the first unit complete, a few badges in the next two
 * units and two exercises started, like the demo's "A few weeks in". most: every exercise but a
 * handful, like "Nearly finished". complete: every badge. oneLeft: every exercise in the first
 * unit but its last, to reach the unit badge moment.
 */
export type Persona = "fresh" | "midway" | "most" | "complete" | "oneLeft";

/** A fixed clock for seeded dates, so postmarks and "earned" labels are stable in snapshots. */
export const FIXED_NOW = new Date("2026-11-20T10:00:00Z");

const daysBefore = (now: Date, days: number) =>
    new Date(now.getTime() - days * 86_400_000).toISOString();

const finish = (now: Date, order: number): Completion => ({ finishedAt: daysBefore(now, order) });

export function emptyProgress(): LocalProgress {
    return { version: 1, started: {}, done: {} };
}

export function personaProgress(
    persona: Persona,
    catalog: CatalogOutline,
    now: Date = FIXED_NOW,
): LocalProgress {
    const progress = emptyProgress();
    const all = catalog.units.flatMap((unit) => unit.exercises);
    const [first, second, third] = catalog.units;
    const add = (ids: readonly string[], offset = 0) => {
        ids.forEach((id, i) => {
            progress.done[id] = finish(now, offset + i);
        });
    };
    const start = (ids: readonly string[]) => {
        ids.forEach((id, i) => {
            progress.started[id] = daysBefore(now, i);
        });
    };

    switch (persona) {
        case "fresh":
            break;
        case "midway": {
            add(first?.exercises ?? [], 10);
            add(second?.exercises.slice(0, 3) ?? [], 3);
            add(third?.exercises.slice(0, 2) ?? [], 1);
            start([second?.exercises[3], third?.exercises[2]].filter((id) => id !== undefined));
            break;
        }
        case "most": {
            const left = all.filter((_, i) => i % 13 === 5);
            add(all.filter((id) => !left.includes(id)));
            start(left.slice(0, 2));
            break;
        }
        case "complete":
            add(all);
            break;
        case "oneLeft":
            add(first?.exercises.slice(0, -1) ?? []);
            break;
    }
    return progress;
}

export function settings(keyboard: Os): LocalSettings {
    return { version: 1, keyboard };
}
