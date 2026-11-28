// Progress: opens, finishes and the merge of browser progress on sign-in. The merge keeps to the
// rules of single writes: known ids only, and finishes only where the plan opens them. Every write
// is the same upsert (the later open and the earlier finish win), so retries, two devices finishing
// at once and a merge run twice all end with one row per exercise and the first finish kept.
import { ExerciseId, planOf, ProgressRecord } from "@cellwise/contract";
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
import { opens, requireOpen } from "./limits";
import { recheck, recheckOn, SubmittedSheet } from "./recheck";

/** Bodies over these sizes answer 413 before they are read. */
export const MERGE_LIMIT = 256 * 1024;
export const WRITE_LIMIT = 64 * 1024;

const tooLarge = () => {
    throw new ApiFailure(413, "payload_too_large");
};

const StartBody = z.object({ exerciseId: ExerciseId });
const CompletionBody = z.object({ exerciseId: ExerciseId, sheet: SubmittedSheet.optional() });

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
        const { exerciseId } = await readJson(c, StartBody);
        known(c, exerciseId);
        const db = requireStore(deps);
        const at = c.var.now.toISOString();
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
        const at = c.var.now.toISOString();
        await mergeProgress(
            db,
            row.id,
            [{ exerciseId: body.exerciseId, openedAt: at, finishedAt: at }],
            c.var.now,
        );
        return c.json(await rowOf(db, row.id, body.exerciseId), 201);
    });

    app.post("/merge", bodyLimit({ maxSize: MERGE_LIMIT, onError: tooLarge }), async (c) => {
        const { row } = await currentAccount(c, deps);
        deps.limiter.hit(c, "progress", row.id);
        const content = contentFor(c, deps);
        const plan = planOf(row, c.var.now);
        // Unknown ids are dropped. A finish the plan doesn't open keeps only its open; a retired
        // exercise counts as Pro, since its access is no longer known.
        const entries = (await readJson(c, ProgressRecord)).flatMap((entry) => {
            const info = content.exercise(entry.exerciseId);
            if (!info && !content.retired.has(entry.exerciseId)) return [];
            const open = opens(info?.entry.access ?? "pro", plan);
            return open ? [entry] : [{ ...entry, finishedAt: null }];
        });
        const db = requireStore(deps);
        if (entries.length > 0) await mergeProgress(db, row.id, entries, c.var.now);
        return c.json(await readProgress(db, row.id));
    });

    return app;
}
