import { existsSync } from "node:fs";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb, MIGRATIONS_FOLDER } from "./index";

const migrationsFolder = MIGRATIONS_FOLDER;

if (!existsSync(`${migrationsFolder}/meta/_journal.json`)) {
    process.stdout.write("No migrations yet. Run pnpm db:generate after adding a schema.\n");
} else {
    const { db, close } = createDb();
    await migrate(db, { migrationsFolder });
    await close();
    process.stdout.write("Migrations applied.\n");
}
