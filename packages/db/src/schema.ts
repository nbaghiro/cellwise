// Drizzle tables. Content lives in code; the database stores only what people do.
import { BillingInterval, Keyboard, PlanId, SubscriptionStatus } from "@cellwise/contract";
import { sql } from "drizzle-orm";
import {
    boolean,
    index,
    integer,
    pgEnum,
    pgTable,
    pgView,
    primaryKey,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const keyboardEnum = pgEnum("keyboard", Keyboard.enum);
export const planEnum = pgEnum("plan", PlanId.enum);
export const billingIntervalEnum = pgEnum("billing_interval", BillingInterval.enum);
export const subscriptionStatusEnum = pgEnum("subscription_status", SubscriptionStatus.enum);

export const users = pgTable("users", {
    id: uuid("id").primaryKey().defaultRandom(),
    /** The account id from Neon Auth. */
    authId: text("auth_id").notNull().unique(),
    name: text("name").notNull().default(""),
    handle: text("handle").unique(),
    keyboard: keyboardEnum("keyboard").notNull().default("mac"),
    weekly: boolean("weekly").notNull().default(false),
    publicProfile: boolean("public_profile").notNull().default(false),
    plan: planEnum("plan").notNull().default("free"),
    /** Set once, when the trial starts, so a second trial can be refused. */
    trialEndsAt: at("trial_ends_at"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at")
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
});

export const exerciseStarts = pgTable(
    "exercise_starts",
    {
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        exerciseId: text("exercise_id").notNull(),
        startedAt: at("started_at").notNull().defaultNow(),
    },
    (t) => [primaryKey({ columns: [t.userId, t.exerciseId] })],
);

export const exerciseCompletions = pgTable(
    "exercise_completions",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        exerciseId: text("exercise_id").notNull(),
        contentVersion: text("content_version").notNull(),
        finishedAt: at("finished_at").notNull().defaultNow(),
        hintsUsed: integer("hints_used").notNull().default(0),
        seconds: integer("seconds").notNull().default(0),
        firstTry: boolean("first_try").notNull().default(false),
    },
    // Unique, so merging browser progress can use ON CONFLICT DO NOTHING and be retried.
    (t) => [
        uniqueIndex("exercise_completions_user_exercise_idx").on(
            t.userId,
            t.exerciseId,
            t.finishedAt,
        ),
    ],
);

/** One row per earned exercise badge: the first completion and its postmark date. */
export const exerciseBadges = pgView("exercise_badges").as((qb) =>
    qb
        .select({
            userId: exerciseCompletions.userId,
            exerciseId: exerciseCompletions.exerciseId,
            earnedAt: sql<Date>`min(${exerciseCompletions.finishedAt})`.as("earned_at"),
        })
        .from(exerciseCompletions)
        .groupBy(exerciseCompletions.userId, exerciseCompletions.exerciseId),
);

export const subscriptions = pgTable(
    "subscriptions",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        stripeCustomerId: text("stripe_customer_id").notNull(),
        stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
        status: subscriptionStatusEnum("status").notNull(),
        interval: billingIntervalEnum("interval").notNull(),
        currentPeriodEnd: at("current_period_end").notNull(),
        cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
        createdAt: at("created_at").notNull().defaultNow(),
        updatedAt: at("updated_at")
            .notNull()
            .defaultNow()
            .$onUpdate(() => new Date()),
    },
    (t) => [index("subscriptions_user_idx").on(t.userId)],
);

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type ExerciseStartRow = typeof exerciseStarts.$inferSelect;
export type ExerciseCompletionRow = typeof exerciseCompletions.$inferSelect;
export type NewExerciseCompletionRow = typeof exerciseCompletions.$inferInsert;
export type ExerciseBadgeRow = typeof exerciseBadges.$inferSelect;
export type SubscriptionRow = typeof subscriptions.$inferSelect;
export type NewSubscriptionRow = typeof subscriptions.$inferInsert;
