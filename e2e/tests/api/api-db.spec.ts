import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
    API_ROUTES,
    expect,
    json,
    requireStandIns,
    surface,
    test,
    TEST_ROUTES,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-DB.

interface Journal {
    entries: { tag: string }[];
}

surface("API-DB", () => {
    requireStandIns();

    test("API-DB-01 the API connects and every migration is applied", async ({ request }) => {
        const folder = resolve(test.info().project.testDir, "../../../packages/db/migrations");
        const journal = JSON.parse(
            readFileSync(resolve(folder, "meta/_journal.json"), "utf8"),
        ) as Journal;
        // The migrator records the sha256 of each file, so an edit after it ran shows up here.
        const expected = journal.entries.map(({ tag }) => ({
            tag,
            hash: createHash("sha256")
                .update(readFileSync(resolve(folder, `${tag}.sql`), "utf8"))
                .digest("hex"),
        }));
        expect(expected.length, "packages/db has migrations").toBeGreaterThan(0);

        const db = await request.get(TEST_ROUTES.db);
        expect(db.status()).toBe(200);
        expect(
            await json<{ connected: boolean; applied: { tag: string; hash: string }[] }>(db),
        ).toEqual({ connected: true, applied: expected });

        const health = await request.get(API_ROUTES.health);
        expect(health.status()).toBe(200);
        expect(await health.json()).toEqual({ ok: true, db: "up" });
    });
});
