import type { ExerciseProgress, ProgressRecord } from "@cellwise/contract";
import { asc, desc, eq, sql } from "drizzle-orm";
import type { Db } from "./index";
import { progress, users } from "./schema";

interface Entry {
    exerciseId: string;
    openedAt: Date;
    finishedAt: Date | null;
}

const later = (a: Date, b: Date) => (b > a ? b : a);
const earlier = (a: Date | null, b: Date | null) => (a && b ? (b < a ? b : a) : (a ?? b));

/** One entry per exercise, combined by the same rule the upsert applies. */
function combine(entries: readonly ExerciseProgress[]): Entry[] {
    const byId = new Map<string, Entry>();
    for (const e of entries) {
        const openedAt = new Date(e.openedAt);
        const finishedAt = e.finishedAt ? new Date(e.finishedAt) : null;
        const seen = byId.get(e.exerciseId);
        byId.set(
            e.exerciseId,
            seen
                ? {
                      exerciseId: e.exerciseId,
                      openedAt: later(seen.openedAt, openedAt),
                      finishedAt: earlier(seen.finishedAt, finishedAt),
                  }
                : { exerciseId: e.exerciseId, openedAt, finishedAt },
        );
    }
    return [...byId.values()];
}

/** Adds the account row on first sign-in. Safe to call on every request. */
export async function ensureUser(db: Db, id: string): Promise<void> {
    await db.insert(users).values({ id }).onConflictDoNothing({ target: users.id });
}

/**
 * Merges progress into an account in one upsert: the later `opened_at` and the earlier
 * `finished_at` win, so a finish is never lost or moved later, and a retry changes nothing.
 * Opening and finishing one exercise are merges of a single entry.
 */
export async function mergeProgress(
    db: Db,
    userId: string,
    entries: readonly ExerciseProgress[],
): Promise<void> {
    const rows = combine(entries).map((e) => ({ userId, ...e }));
    if (rows.length === 0) return;
    await db
        .insert(progress)
        .values(rows)
        .onConflictDoUpdate({
            target: [progress.userId, progress.exerciseId],
            set: {
                openedAt: sql`greatest(${progress.openedAt}, excluded.opened_at)`,
                // least() skips nulls, so an unfinished entry never clears a finish.
                finishedAt: sql`least(${progress.finishedAt}, excluded.finished_at)`,
            },
        });
}

/** The account's progress, most recently opened first. */
export async function readProgress(db: Db, userId: string): Promise<ProgressRecord> {
    const rows = await db
        .select({
            exerciseId: progress.exerciseId,
            openedAt: progress.openedAt,
            finishedAt: progress.finishedAt,
        })
        .from(progress)
        .where(eq(progress.userId, userId))
        .orderBy(desc(progress.openedAt), asc(progress.exerciseId));
    return rows.map((r) => ({
        exerciseId: r.exerciseId,
        openedAt: r.openedAt.toISOString(),
        finishedAt: r.finishedAt?.toISOString() ?? null,
    }));
}
