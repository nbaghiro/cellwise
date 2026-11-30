// Runs against a real Postgres when CELLWISE_TEST_DATABASE_URL is set. Each run creates its own
// database on that server, applies the migrations, and drops it afterwards.
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDb, type DbHandle } from "./index";
import { handleHolder, replaceAccount } from "./accounts";
import { ensureUser, mergeProgress, readProgress } from "./progress";
import { progress, users } from "./schema";

const serverUrl = process.env["CELLWISE_TEST_DATABASE_URL"];
const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

const day = (n: number) => new Date(Date.UTC(2026, 10, n, 12)).toISOString();

describe.skipIf(!serverUrl)("progress in Postgres", () => {
    const base = new URL(serverUrl ?? "postgres://localhost/unused");
    const name = `${base.pathname.slice(1) || "cellwise"}_t${randomBytes(4).toString("hex")}`;
    const admin = postgres(base.toString(), { max: 1, onnotice: () => undefined });
    let handle: DbHandle | undefined;
    const db = () => {
        if (!handle) throw new Error("The test database isn't ready.");
        return handle.db;
    };

    beforeAll(async () => {
        await admin.unsafe(`create database "${name}"`);
        const url = new URL(base);
        url.pathname = `/${name}`;
        handle = createDb(url.toString(), { max: 4 });
        await migrate(handle.db, { migrationsFolder });
    });

    afterAll(async () => {
        await handle?.close();
        await admin.unsafe(`drop database if exists "${name}" with (force)`);
        await admin.end({ timeout: 5 });
    });

    beforeEach(async () => {
        await db().delete(users);
        await ensureUser(db(), "ada");
    });

    it("adds progress to an empty account", async () => {
        await mergeProgress(db(), "ada", [
            { exerciseId: "formulas/a", openedAt: day(3), finishedAt: day(2) },
            { exerciseId: "formulas/b", openedAt: day(4), finishedAt: null },
        ]);
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "formulas/b", openedAt: day(4), finishedAt: null },
            { exerciseId: "formulas/a", openedAt: day(3), finishedAt: day(2) },
        ]);
    });

    it("keeps the earlier finish and the later open when writes overlap", async () => {
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(5), finishedAt: day(1) },
            { exerciseId: "units/b", openedAt: day(2), finishedAt: day(2) },
            { exerciseId: "units/c", openedAt: day(1), finishedAt: null },
        ]);
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(3), finishedAt: day(3) },
            { exerciseId: "units/b", openedAt: day(6), finishedAt: day(1) },
            { exerciseId: "units/c", openedAt: day(2), finishedAt: day(2) },
            { exerciseId: "units/d", openedAt: day(1), finishedAt: null },
        ]);
        const byId = Object.fromEntries(
            (await readProgress(db(), "ada")).map((p) => [p.exerciseId, p]),
        );
        expect(byId["units/a"]).toMatchObject({ openedAt: day(5), finishedAt: day(1) });
        expect(byId["units/b"]).toMatchObject({ openedAt: day(6), finishedAt: day(1) });
        expect(byId["units/c"]).toMatchObject({ openedAt: day(2), finishedAt: day(2) });
        expect(byId["units/d"]).toMatchObject({ openedAt: day(1), finishedAt: null });
    });

    it("never clears a finish when an unfinished entry arrives", async () => {
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(1), finishedAt: day(1) },
        ]);
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(9), finishedAt: null },
        ]);
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "units/a", openedAt: day(9), finishedAt: day(1) },
        ]);
    });

    it("brings times after the server's clock back to it", async () => {
        await mergeProgress(
            db(),
            "ada",
            [
                { exerciseId: "units/a", openedAt: day(20), finishedAt: day(25) },
                { exerciseId: "units/b", openedAt: day(6), finishedAt: null },
            ],
            new Date(day(10)),
        );
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "units/a", openedAt: day(10), finishedAt: day(10) },
            { exerciseId: "units/b", openedAt: day(6), finishedAt: null },
        ]);
    });

    it("keeps an earlier finish that arrives late", async () => {
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(1), finishedAt: day(1) },
        ]);
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "units/a", openedAt: day(1), finishedAt: day(1) },
        ]);
    });

    it("gives the same result when retried", async () => {
        const body = [
            { exerciseId: "units/a", openedAt: day(2), finishedAt: day(1) },
            { exerciseId: "units/b", openedAt: day(3), finishedAt: null },
        ];
        await mergeProgress(db(), "ada", body);
        const once = await readProgress(db(), "ada");
        await mergeProgress(db(), "ada", body);
        await mergeProgress(db(), "ada", body);
        expect(await readProgress(db(), "ada")).toEqual(once);
    });

    it("combines repeated ids in one request instead of failing", async () => {
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(2), finishedAt: day(4) },
            { exerciseId: "units/a", openedAt: day(5), finishedAt: null },
            { exerciseId: "units/a", openedAt: day(1), finishedAt: day(3) },
        ]);
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "units/a", openedAt: day(5), finishedAt: day(3) },
        ]);
    });

    it("lets two merges run at once without losing either", async () => {
        await Promise.all([
            mergeProgress(db(), "ada", [
                { exerciseId: "units/a", openedAt: day(2), finishedAt: day(2) },
            ]),
            mergeProgress(db(), "ada", [
                { exerciseId: "units/a", openedAt: day(3), finishedAt: day(1) },
            ]),
        ]);
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "units/a", openedAt: day(3), finishedAt: day(1) },
        ]);
    });

    it("does nothing for an empty request, and keeps accounts apart", async () => {
        await ensureUser(db(), "bea");
        await mergeProgress(db(), "ada", []);
        await mergeProgress(db(), "bea", [
            { exerciseId: "units/a", openedAt: day(1), finishedAt: day(1) },
        ]);
        expect(await readProgress(db(), "ada")).toEqual([]);
        expect(await readProgress(db(), "bea")).toHaveLength(1);
    });

    it("deletes an account's progress with the account", async () => {
        await ensureUser(db(), "ada");
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/a", openedAt: day(1), finishedAt: null },
        ]);
        await db().delete(users).where(eq(users.id, "ada"));
        expect(await db().select().from(progress)).toEqual([]);
    });

    it("refuses progress for an account that doesn't exist", async () => {
        await expect(
            mergeProgress(db(), "nobody", [
                { exerciseId: "units/a", openedAt: day(1), finishedAt: null },
            ]),
        ).rejects.toThrow();
    });

    it("replaces an account's row and progress wholesale, leaving other accounts alone", async () => {
        await ensureUser(db(), "grace");
        await mergeProgress(db(), "grace", [
            { exerciseId: "units/g", openedAt: day(1), finishedAt: day(1) },
        ]);
        await mergeProgress(db(), "ada", [
            { exerciseId: "units/old", openedAt: day(1), finishedAt: day(1) },
        ]);
        const state = {
            handle: "ada",
            keyboard: "windows" as const,
            trialStartedAt: new Date(day(2)),
            proUntil: new Date(day(20)),
            stripeCustomerId: null,
            createdAt: new Date(day(1)),
            progress: [
                {
                    exerciseId: "units/a",
                    openedAt: new Date(day(3)),
                    finishedAt: new Date(day(3)),
                },
                { exerciseId: "units/b", openedAt: new Date(day(4)), finishedAt: null },
            ],
        };
        await replaceAccount(db(), "ada", state);
        await replaceAccount(db(), "ada", state);
        expect(await readProgress(db(), "ada")).toEqual([
            { exerciseId: "units/b", openedAt: day(4), finishedAt: null },
            { exerciseId: "units/a", openedAt: day(3), finishedAt: day(3) },
        ]);
        const [row] = await db().select().from(users).where(eq(users.id, "ada"));
        expect(row).toMatchObject({
            handle: "ada",
            keyboard: "windows",
            createdAt: new Date(day(1)),
        });
        expect(await readProgress(db(), "grace")).toHaveLength(1);
        expect(await handleHolder(db(), "ada", "grace")).toBe("ada");
        expect(await handleHolder(db(), "ada", "ada")).toBeNull();
    });
});
