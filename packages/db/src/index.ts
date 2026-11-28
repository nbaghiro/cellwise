import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

export const LOCAL_DATABASE_URL = "postgres://cellwise:cellwise@127.0.0.1:8145/cellwise";

export function createDb(url = process.env["DATABASE_URL"] ?? LOCAL_DATABASE_URL) {
    const client = postgres(url);
    return { db: drizzle(client), close: () => client.end() };
}
