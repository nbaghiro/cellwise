import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import type { Db } from "./index";

export const MIGRATIONS_FOLDER = fileURLToPath(new URL("../migrations", import.meta.url));

interface Journal {
    entries: { tag: string; when: number }[];
}

/** The migrations drizzle-kit wrote, in order, with the time each was generated. */
export function journal(folder = MIGRATIONS_FOLDER): Journal["entries"] {
    const file = readFileSync(`${folder}/meta/_journal.json`, "utf8");
    return (JSON.parse(file) as Journal).entries;
}

export interface AppliedMigration {
    readonly tag: string;
    /** The sha256 of the .sql file the migrator recorded when it applied it. */
    readonly hash: string;
}

/**
 * The migrations applied to the database, in journal order. The migrator records each one with
 * the time it was generated, so rows are matched to the journal on that.
 */
export async function appliedMigrations(
    db: Db,
    folder = MIGRATIONS_FOLDER,
): Promise<AppliedMigration[]> {
    const exists = await db.execute<{ table: string | null }>(
        sql`select to_regclass('drizzle.__drizzle_migrations')::text as table`,
    );
    if (!exists[0]?.table) return [];
    const rows = await db.execute<{ created_at: string; hash: string }>(
        sql`select created_at, hash from drizzle.__drizzle_migrations`,
    );
    const applied = new Map(rows.map((row) => [Number(row.created_at), row.hash]));
    return journal(folder).flatMap((entry) => {
        const hash = applied.get(entry.when);
        return hash === undefined ? [] : [{ tag: entry.tag, hash }];
    });
}
