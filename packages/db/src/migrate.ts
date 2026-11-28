import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./index";

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

if (!existsSync(`${migrationsFolder}/meta/_journal.json`)) {
    process.stdout.write("No migrations yet. Run pnpm db:generate after adding a schema.\n");
} else {
    const { db, close } = createDb();
    await migrate(db, { migrationsFolder });
    await close();
    process.stdout.write("Migrations applied.\n");
}
