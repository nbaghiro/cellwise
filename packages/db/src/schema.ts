// Drizzle tables. Content lives in code; the database stores only what people do, and nothing
// that can be worked out when it's read (the plan, badges, counts, the Continue list).
import { Keyboard } from "@cellwise/contract";
import { pgEnum, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const keyboardEnum = pgEnum("keyboard", Keyboard.enum);

export const users = pgTable("users", {
    /** The Neon Auth user id. */
    id: text("id").primaryKey(),
    /** Having a handle means the public profile is on. */
    handle: text("handle").unique(),
    keyboard: keyboardEnum("keyboard").notNull().default("mac"),
    /** Set once, so a second trial can be refused. */
    trialStartedAt: at("trial_started_at"),
    stripeCustomerId: text("stripe_customer_id"),
    /** Set by the Stripe webhook to the end of the paid period. */
    proUntil: at("pro_until"),
    createdAt: at("created_at").notNull().defaultNow(),
});

export const progress = pgTable(
    "progress",
    {
        userId: text("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        /** The stable slug, such as `formulas/lock-it-with-dollar`. */
        exerciseId: text("exercise_id").notNull(),
        /** Last opened. */
        openedAt: at("opened_at").notNull().defaultNow(),
        /** The first finish, written once: the badge's postmark date. */
        finishedAt: at("finished_at"),
    },
    (t) => [primaryKey({ columns: [t.userId, t.exerciseId] })],
);

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type ProgressRow = typeof progress.$inferSelect;
export type NewProgressRow = typeof progress.$inferInsert;
