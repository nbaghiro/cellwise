import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { appliedMigrations } from "./migrations";
import * as schema from "./schema";

export * from "./accounts";
export * from "./migrations";
export * from "./progress";
export * from "./schema";
export { schema };

export const LOCAL_DATABASE_URL = "postgres://cellwise:cellwise@127.0.0.1:8145/cellwise";

export interface DbOptions {
    /** Seconds to wait for a connection before failing. */
    connectTimeout?: number;
    max?: number;
}

export function createDb(
    url = process.env["DATABASE_URL"] ?? LOCAL_DATABASE_URL,
    options: DbOptions = {},
) {
    const client = postgres(url, {
        connect_timeout: options.connectTimeout ?? 10,
        max: options.max ?? 10,
        onnotice: () => undefined,
    });
    const db = drizzle(client, { schema });
    return {
        db,
        /** Resolves when a trivial query round-trips. */
        ping: async () => {
            await db.execute(sql`select 1`);
        },
        /** The migrations applied to this database, with the hash recorded for each. */
        applied: () => appliedMigrations(db),
        close: () => client.end({ timeout: 5 }),
    };
}

export type Db = ReturnType<typeof createDb>["db"];
export type DbHandle = ReturnType<typeof createDb>;
