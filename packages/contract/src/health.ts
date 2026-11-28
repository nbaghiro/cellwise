import { z } from "zod";

/** `skipped` means the API runs without a database configured. */
export const DbStatus = z.enum(["up", "down", "skipped"]);
export type DbStatus = z.infer<typeof DbStatus>;

/** `ok` is false only when the database is down; the API then answers 503. */
export const Health = z.object({ ok: z.boolean(), db: DbStatus });
export type Health = z.infer<typeof Health>;
