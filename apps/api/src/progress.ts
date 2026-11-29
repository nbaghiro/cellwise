// Progress: opens and finishes. Every write is the same upsert (the later open and the earlier
// finish win), so retries, two devices finishing at once and an outbox sent twice all end with one
// row per exercise and the first finish kept. A write the app queued in the account's outbox
// (offline, the API down, or a session that ended) carries the time it happened, which may be up
// to 30 days back and never ahead of the server.
import { ExerciseId, planOf } from "@cellwise/contract";
import { mergeProgress, readProgress } from "@cellwise/db";
import type { Db } from "@cellwise/db";
import type { Context } from "hono";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { accountContext, currentAccount, requireStore } from "./auth";
import type { AccountDeps, AppEnv } from "./auth";
import { contentFor } from "./catalog";
import { ApiFailure, readJson } from "./errors";
import { requireOpen } from "./limits";
import { recheck, recheckOn, SubmittedSheet } from "./recheck";

/** Bodies over this size answer 413 before they are read. */
export const WRITE_LIMIT = 64 * 1024;

/** How far back a queued write's time may go. */
const QUEUED_FOR_MS = 30 * 86_400_000;

const tooLarge = () => {
    throw new ApiFailure(413, "payload_too_large");
};

const Timestamp = z.iso.datetime({ offset: true });
const StartBody = z.object({ exerciseId: ExerciseId, at: Timestamp.optional() });
const CompletionBody = z.object({
    exerciseId: ExerciseId,
    at: Timestamp.optional(),
    sheet: SubmittedSheet.optional(),
});

/** The time a write happened: the server's now, or a queued write's own time within bounds. */
function writtenAt(now: Date, at: string | undefined): string {
    if (!at) return now.toISOString();
    const t = Math.min(now.getTime(), Math.max(Date.parse(at), now.getTime() - QUEUED_FOR_MS));
    return new Date(t).toISOString();
}

async function rowOf(db: Db, userId: string, exerciseId: string) {
    const all = await readProgress(db, userId);
    return all.find((p) => p.exerciseId === exerciseId) ?? null;
}

export function progressRoutes(deps: AccountDeps) {
    const app = new Hono<AppEnv>();
    app.use(accountContext(deps));

    const known = (c: Context<AppEnv>, id: string) => {
        const info = contentFor(c, deps).exercise(id);
        if (!info)
            throw new ApiFailure(400, "invalid", [
                { path: ["exerciseId"], message: "No exercise has this id." },
            ]);
        return info;
    };

    app.get("/", async (c) => {
        const { row } = await currentAccount(c, deps);
        return c.json(await readProgress(requireStore(deps), row.id));
    });

    app.post("/starts", bodyLimit({ maxSize: WRITE_LIMIT, onError: tooLarge }), async (c) => {
        const { row } = await currentAccount(c, deps);
        deps.limiter.hit(c, "progress", row.id);
        const { exerciseId, at: queued } = await readJson(c, StartBody);
        known(c, exerciseId);
        const db = requireStore(deps);
        const at = writtenAt(c.var.now, queued);
        await mergeProgress(
            db,
            row.id,
            [{ exerciseId, openedAt: at, finishedAt: null }],
            c.var.now,
        );
        return c.json(await rowOf(db, row.id, exerciseId), 201);
    });

    app.post("/completions", bodyLimit({ maxSize: WRITE_LIMIT, onError: tooLarge }), async (c) => {
        const { row } = await currentAccount(c, deps);
        deps.limiter.hit(c, "progress", row.id);
        const body = await readJson(c, CompletionBody);
        const info = known(c, body.exerciseId);
        requireOpen(info.entry.access, planOf(row, c.var.now));
        if (recheckOn(c, deps)) {
            if (!body.sheet)
                throw new ApiFailure(400, "invalid", [
                    { path: ["sheet"], message: "The re-check needs the final sheet." },
                ]);
            if (!recheck(info.entry, body.sheet, c.var.now))
                throw new ApiFailure(422, "check_failed");
        }
        const db = requireStore(deps);
        const at = writtenAt(c.var.now, body.at);
        await mergeProgress(
            db,
            row.id,
            [{ exerciseId: body.exerciseId, openedAt: at, finishedAt: at }],
            c.var.now,
        );
        return c.json(await rowOf(db, row.id, body.exerciseId), 201);
    });

    return app;
}
