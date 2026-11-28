import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { API_ROUTES, expect, surface, test } from "../../src/support";
import { json, TEST_ROUTES } from "./api-stand-ins";

// Ids from .docs/e2e-surfaces.md, API-DB.

interface Journal {
    entries: { tag: string }[];
}

surface("API-DB", () => {
    test("API-DB-01 the API connects and every migration is applied", async ({ request }) => {
        const file = resolve(
            test.info().project.testDir,
            "../../../packages/db/migrations/meta/_journal.json",
        );
        const journal = JSON.parse(readFileSync(file, "utf8")) as Journal;
        const tags = journal.entries.map((entry) => entry.tag);
        expect(tags.length, "packages/db has migrations").toBeGreaterThan(0);

        const db = await request.get(TEST_ROUTES.db);
        expect(db.status()).toBe(200);
        expect(await json<{ connected: boolean; applied: string[] }>(db)).toEqual({
            connected: true,
            applied: tags,
        });

        const health = await request.get(API_ROUTES.health);
        expect(health.status()).toBe(200);
        expect(await health.json()).toEqual({ ok: true });
    });
});
