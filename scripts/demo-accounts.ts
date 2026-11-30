// Accounts with known passwords, one for each stage a learner can be at, for testing and for
// showing Cellwise to people. They're ordinary accounts: `pnpm demo:seed` signs each one up the
// usual way and then writes the history below into its row and progress. See .docs/demo-accounts.md.
//
// Each history is built from the real catalogue and dated back from the moment the seed runs, so
// "signed up two weeks ago" stays true whenever it runs. The same moment always gives the same
// history.
import { catalog } from "../packages/content/src/catalog";
import type { Unit } from "../packages/content/src/schema";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export type Stage =
    "new" | "starter" | "trial" | "trial-ended" | "pro" | "pro-nearly-all" | "lapsed";

/** What the learner did: the first `count` exercises of a unit, in catalogue order. */
interface Run {
    readonly unit: string;
    readonly count: number;
}

interface Plan {
    readonly createdDaysAgo: number;
    /** When the 14-day trial started, or null for never. */
    readonly trialDaysAgo: number | null;
    /** Pro until this many days from now (negative: ended that long ago), or null for never. */
    readonly proUntilDays: number | null;
    /** The last finish was this many days ago. */
    readonly lastActiveDaysAgo: number;
    /** Finished, in the order they were done. */
    readonly finished: readonly Run[];
    /** Opened and not finished: an exercise id and how many days ago it was last opened. */
    readonly open: readonly (readonly [id: string, daysAgo: number])[];
}

export interface DemoAccount {
    readonly stage: Stage;
    /** The line in the sign-in picker. */
    readonly label: string;
    readonly email: string;
    readonly name: string;
    readonly keyboard: "mac" | "windows";
    readonly handle: string | null;
    /** What signing in shows, for the docs and the seed's summary. */
    readonly shows: string;
    readonly plan: Plan;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
    {
        stage: "new",
        label: "New",
        email: "demo+new@cellwise.app",
        name: "Noah Bennett",
        keyboard: "mac",
        handle: null,
        shows: "Signed up today on Free with nothing done: an empty library, no badges, no Continue.",
        plan: {
            createdDaysAgo: 0,
            trialDaysAgo: null,
            proUntilDays: null,
            lastActiveDaysAgo: 0,
            finished: [],
            open: [],
        },
    },
    {
        stage: "starter",
        label: "Getting started",
        email: "demo+starter@cellwise.app",
        name: "Lena Fischer",
        keyboard: "mac",
        handle: null,
        shows:
            "Two weeks in on Free: 13 exercises of the Excel starter course done (Grid basics and " +
            "Formatting), two in Continue, Pro exercises locked and the trial still on offer.",
        plan: {
            createdDaysAgo: 14,
            trialDaysAgo: null,
            proUntilDays: null,
            lastActiveDaysAgo: 1,
            finished: [
                { unit: "grid-basics", count: 10 },
                { unit: "formatting", count: 3 },
            ],
            open: [
                ["grid-basics/rows-columns-sheets", 1],
                ["formatting/merge-or-centre-across", 0.2],
            ],
        },
    },
    {
        stage: "trial",
        label: "On a trial",
        email: "demo+trial@cellwise.app",
        name: "Ravi Menon",
        keyboard: "mac",
        handle: null,
        shows:
            "Trial started 5 days ago with 9 days left: 25 done across Formulas, Everyday " +
            "functions and Lookups, three in Continue, the trial banner showing.",
        plan: {
            createdDaysAgo: 26,
            trialDaysAgo: 5,
            proUntilDays: null,
            lastActiveDaysAgo: 0.3,
            finished: [
                { unit: "formulas", count: 10 },
                { unit: "everyday-functions", count: 9 },
                { unit: "lookups", count: 6 },
            ],
            open: [
                ["formulas/other-workbooks", 2],
                ["everyday-functions/averageifs-maxifs-minifs", 1],
                ["lookups/when-nothing-is-found", 0.1],
            ],
        },
    },
    {
        stage: "trial-ended",
        label: "Trial ended",
        email: "demo+trial-ended@cellwise.app",
        name: "Chloe Martin",
        keyboard: "mac",
        handle: null,
        shows:
            "Trial started 20 days ago and ended without paying: back on Free, so Pro exercises " +
            "open read-only, while all 34 badges stay, including Tables, finished during the trial.",
        plan: {
            createdDaysAgo: 34,
            trialDaysAgo: 20,
            proUntilDays: null,
            lastActiveDaysAgo: 7,
            finished: [
                { unit: "grid-basics", count: 14 },
                { unit: "tables", count: 10 },
                { unit: "formulas", count: 6 },
                { unit: "formatting", count: 4 },
            ],
            open: [
                ["formulas/reading-errors", 7],
                ["formatting/borders-and-styles", 2],
            ],
        },
    },
    {
        stage: "pro",
        label: "Pro, midway",
        email: "demo+pro@cellwise.app",
        name: "Amara Osei",
        keyboard: "mac",
        handle: "amara-osei",
        shows:
            "Pro for about four months: 90 done, six whole units, the Excel starter course badge " +
            "and a public profile at /u/amara-osei.",
        plan: {
            createdDaysAgo: 150,
            trialDaysAgo: 140,
            proUntilDays: 18,
            lastActiveDaysAgo: 0.5,
            finished: [
                { unit: "grid-basics", count: 14 },
                { unit: "formatting", count: 10 },
                { unit: "formulas", count: 14 },
                { unit: "everyday-functions", count: 14 },
                { unit: "tables", count: 10 },
                { unit: "lookups", count: 13 },
                { unit: "text", count: 8 },
                { unit: "dates-and-times", count: 7 },
            ],
            open: [
                ["text/textsplit", 3],
                ["dates-and-times/dates-stored-as-text", 1],
                ["data-tools/sort", 0.2],
            ],
        },
    },
    {
        stage: "pro-nearly-all",
        label: "Pro, nearly everything",
        email: "demo+pro-nearly-all@cellwise.app",
        name: "Kenji Watanabe",
        keyboard: "windows",
        handle: "kenji-watanabe",
        shows:
            "Pro on a yearly plan for ten months with the Windows keyboard: 170 done, 13 of 15 " +
            "unit badges, 4 of 5 course badges and a public profile at /u/kenji-watanabe.",
        plan: {
            createdDaysAgo: 300,
            trialDaysAgo: 296,
            proUntilDays: 68,
            lastActiveDaysAgo: 1,
            finished: [
                { unit: "grid-basics", count: 14 },
                { unit: "formatting", count: 10 },
                { unit: "formulas", count: 14 },
                { unit: "everyday-functions", count: 14 },
                { unit: "tables", count: 10 },
                { unit: "lookups", count: 13 },
                { unit: "data-tools", count: 13 },
                { unit: "conditional-formatting", count: 9 },
                { unit: "text", count: 12 },
                { unit: "dynamic-arrays", count: 14 },
                { unit: "pivottables", count: 14 },
                { unit: "charts", count: 13 },
                { unit: "workbook-setup-and-printing", count: 11 },
                { unit: "dates-and-times", count: 6 },
                { unit: "keyboard", count: 3 },
            ],
            open: [
                ["keyboard/formatting-keys", 1],
                ["dates-and-times/times-and-durations", 4],
            ],
        },
    },
    {
        stage: "lapsed",
        label: "Lapsed",
        email: "demo+lapsed@cellwise.app",
        name: "Sofia Lindqvist",
        keyboard: "mac",
        handle: null,
        shows:
            "Was Pro until 10 days ago and is back on Free: 40 done and kept, the Excel starter " +
            "course badge, and the two Pro exercises left open now locked, so Continue suggests " +
            "a free one instead.",
        plan: {
            createdDaysAgo: 200,
            trialDaysAgo: 190,
            proUntilDays: -10,
            lastActiveDaysAgo: 12,
            finished: [
                { unit: "grid-basics", count: 14 },
                { unit: "formatting", count: 10 },
                { unit: "formulas", count: 8 },
                { unit: "charts", count: 5 },
                { unit: "everyday-functions", count: 3 },
            ],
            open: [
                ["formulas/other-sheets", 12],
                ["charts/switch-rows-and-columns", 15],
            ],
        },
    },
];

export interface DemoProgress {
    readonly exerciseId: string;
    readonly openedAt: Date;
    readonly finishedAt: Date | null;
}

export interface DemoHistory {
    readonly createdAt: Date;
    readonly trialStartedAt: Date | null;
    readonly proUntil: Date | null;
    /** Oldest first. */
    readonly progress: readonly DemoProgress[];
}

/** A small seeded generator, so the same account and moment give the same history. */
function random(seed: string): () => number {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => {
        h = (h + 0x6d2b79f5) | 0;
        let t = Math.imul(h ^ (h >>> 15), 1 | h);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface Picked {
    readonly id: string;
    readonly minutes: number;
    readonly pro: boolean;
}

/**
 * Spreads finishes over a span in sessions on separate days, a few exercises at a sitting, each
 * taking about its listed minutes. Times only go forward and stay inside the span.
 */
function schedule(
    items: readonly Picked[],
    from: number,
    to: number,
    rand: () => number,
): DemoProgress[] {
    if (items.length === 0) return [];
    const days = Math.max(1, Math.floor((to - from) / DAY));
    const sessions = Math.min(items.length, Math.max(1, Math.round(days * 0.6)));
    const out: DemoProgress[] = [];
    let at = from;
    let next = 0;
    for (let s = 0; s < sessions; s++) {
        const share = Math.round(((s + 1) * items.length) / sessions) - next;
        const slot = from + ((to - from) * (s + 0.5 + (rand() - 0.5) * 0.6)) / sessions;
        at = Math.max(at + 10 * MINUTE, Math.min(slot, to - share * 20 * MINUTE));
        for (const item of items.slice(next, next + share)) {
            const opened = at;
            const finished = opened + (item.minutes + rand() * 4) * MINUTE;
            out.push({
                exerciseId: item.id,
                openedAt: new Date(opened),
                finishedAt: new Date(finished),
            });
            at = finished + (1 + rand() * 6) * MINUTE;
        }
        next += share;
    }
    return out;
}

/** The account's row times and progress, dated back from `now`. */
export function demoHistory(
    account: DemoAccount,
    now: Date,
    units: readonly Unit[] = catalog().units,
): DemoHistory {
    const { plan } = account;
    const t = now.getTime();
    const ago = (days: number) => t - days * DAY;
    const rand = random(`${account.email}|${now.toISOString().slice(0, 10)}`);
    const createdAt = ago(plan.createdDaysAgo) - (plan.createdDaysAgo === 0 ? 20 * MINUTE : 0);
    const trialStartedAt = plan.trialDaysAgo === null ? null : ago(plan.trialDaysAgo);
    const proUntil = plan.proUntilDays === null ? null : t + plan.proUntilDays * DAY;

    const picked: Picked[] = plan.finished.flatMap((run) => {
        const unit = units.find((u) => u.slug === run.unit);
        if (!unit) throw new Error(`${account.stage}: there's no unit ${run.unit}`);
        if (run.count > unit.exercises.length)
            throw new Error(`${account.stage}: ${run.unit} has ${String(unit.exercises.length)}`);
        return unit.exercises.slice(0, run.count).map((e) => ({
            id: `${unit.slug}/${e.slug}`,
            minutes: e.minutes,
            pro: e.access === "pro",
        }));
    });

    // Free exercises open any time; Pro ones only while the trial or Pro was running, which for
    // these accounts is one stretch from the trial's start.
    const end = ago(plan.lastActiveDaysAgo) - 2 * HOUR;
    const start = createdAt + 10 * MINUTE;
    const proFrom = trialStartedAt ?? Infinity;
    const proTo = Math.min(end, Math.max(proFrom + 14 * DAY, proUntil ?? 0));
    const firstPro = picked.findIndex((p) => p.pro);
    const before = firstPro < 0 ? picked : picked.slice(0, firstPro);
    const after = firstPro < 0 ? [] : picked.slice(firstPro);
    if (after.length > 0 && !(proFrom < proTo))
        throw new Error(`${account.stage}: Pro exercises were done without Pro or a trial`);
    const finished = [
        ...schedule(before, start, after.length > 0 ? proFrom : end, rand),
        ...schedule(after, proFrom, proTo, rand),
    ];

    const open = plan.open.map(([id, daysAgo]) => {
        const exerciseId = id;
        const opened = ago(daysAgo) - rand() * 3 * HOUR;
        return { exerciseId, openedAt: new Date(Math.max(opened, start)), finishedAt: null };
    });

    return {
        createdAt: new Date(createdAt),
        trialStartedAt: trialStartedAt === null ? null : new Date(trialStartedAt),
        proUntil: proUntil === null ? null : new Date(proUntil),
        progress: [...finished, ...open].sort(
            (a, b) => a.openedAt.getTime() - b.openedAt.getTime(),
        ),
    };
}

/** The local password, used only with stand-ins when DEMO_ACCOUNT_PASSWORD isn't set. */
export const STAND_IN_PASSWORD = "cellwise-demo";

/** The value of VITE_DEMO_ACCOUNTS for these accounts and their password. */
export function pickerList(password: string, accounts = DEMO_ACCOUNTS): string {
    return JSON.stringify(accounts.map((a) => ({ label: a.label, email: a.email, password })));
}
