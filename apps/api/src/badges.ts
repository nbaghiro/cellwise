// Badges, worked out from progress and the catalogue on every read. An exercise badge is its first
// finish. A unit badge is earned once every exercise the unit had at that moment is finished, so
// a later release that adds an exercise doesn't take it away. A course badge needs every unit
// badge in the course. Badges for exercises no longer in the catalogue come back marked retired.
import type { ProgressRecord } from "@cellwise/contract";
import { readProgress, users } from "@cellwise/db";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { accountContext, currentAccount, requireStore } from "./auth";
import type { AccountDeps, AppEnv } from "./auth";
import { contentFor } from "./catalog";
import type { Content, ExerciseInfo } from "./catalog";
import { ApiFailure } from "./errors";

export interface Badges {
    exercises: { id: string; earnedAt: string; retired?: true }[];
    units: { slug: string; earnedAt: string }[];
    courses: { id: string; earnedAt: string }[];
}

/** The earliest moment every exercise the unit had by then was finished, or null. */
function unitEarnedAt(list: readonly ExerciseInfo[], done: ReadonlyMap<string, number>) {
    if (list.length === 0) return null;
    const finishes = [...new Set(list.flatMap((e) => done.get(e.id) ?? []))].sort((a, b) => a - b);
    for (const t of finishes) {
        const due = list.filter((e) => (e.since?.getTime() ?? -Infinity) <= t);
        if (due.length > 0 && due.every((e) => (done.get(e.id) ?? Infinity) <= t)) return t;
    }
    return null;
}

export function deriveBadges(progress: ProgressRecord, content: Content): Badges {
    const done = new Map<string, number>();
    const exercises: Badges["exercises"] = [];
    const ordered = [...progress].sort(
        (a, b) =>
            Date.parse(a.finishedAt ?? "") - Date.parse(b.finishedAt ?? "") ||
            a.exerciseId.localeCompare(b.exerciseId),
    );
    for (const p of ordered) {
        if (!p.finishedAt) continue;
        if (content.exercise(p.exerciseId)) {
            done.set(p.exerciseId, Date.parse(p.finishedAt));
            exercises.push({ id: p.exerciseId, earnedAt: p.finishedAt });
        } else if (content.retired.has(p.exerciseId)) {
            exercises.push({ id: p.exerciseId, earnedAt: p.finishedAt, retired: true });
        }
    }
    const unitAt = new Map<string, number>();
    for (const unit of content.catalog.units) {
        const at = unitEarnedAt(
            content.exercises.filter((e) => e.unit.slug === unit.slug),
            done,
        );
        if (at !== null) unitAt.set(unit.slug, at);
    }
    const iso = (t: number) => new Date(t).toISOString();
    const units = content.catalog.units.flatMap((u) => {
        const at = unitAt.get(u.slug);
        return at === undefined ? [] : [{ slug: u.slug, earnedAt: iso(at) }];
    });
    const courses = content.catalog.courses.flatMap((course) => {
        const times = course.units.map((slug) => unitAt.get(slug));
        if (times.length === 0 || times.some((t) => t === undefined)) return [];
        return [{ id: course.slug, earnedAt: iso(Math.max(...times.map((t) => t ?? 0))) }];
    });
    return { exercises, units, courses };
}

export function badgeRoutes(deps: AccountDeps) {
    const app = new Hono<AppEnv>();
    app.use(accountContext(deps));

    app.get("/badges", async (c) => {
        const { row } = await currentAccount(c, deps);
        const progress = await readProgress(requireStore(deps), row.id);
        return c.json(deriveBadges(progress, contentFor(c, deps)));
    });

    // Public profiles: name and badges only, for accounts with a handle.
    app.get("/profiles/:handle", async (c) => {
        const db = requireStore(deps);
        const handle = c.req.param("handle");
        const [row] = await db.select().from(users).where(eq(users.handle, handle));
        if (!row || !deps.auth) throw new ApiFailure(404, "not_found");
        const name = await deps.auth.publicName(row.id);
        const progress = await readProgress(db, row.id);
        c.header("Cache-Control", "no-cache");
        return c.json({
            name: name ?? handle,
            handle,
            badges: deriveBadges(progress, contentFor(c, deps)),
        });
    });

    return app;
}
