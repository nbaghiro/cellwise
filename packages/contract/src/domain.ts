import { z } from "zod";

const Timestamp = z.iso.datetime({ offset: true });

/** Stable exercise slug, "unit/exercise", such as `formulas/lock-it-with-dollar`. */
export const ExerciseId = z
    .string()
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
export type ExerciseId = z.infer<typeof ExerciseId>;

export const Keyboard = z.enum(["mac", "windows"]);
export type Keyboard = z.infer<typeof Keyboard>;

/** The plan an account holds. A trial is Free with a trial end in the future. */
export const PlanId = z.enum(["free", "pro"]);
export type PlanId = z.infer<typeof PlanId>;

/** What the account can open right now. */
export const Plan = z.enum(["free", "trial", "pro"]);
export type Plan = z.infer<typeof Plan>;

export const BillingInterval = z.enum(["month", "year"]);
export type BillingInterval = z.infer<typeof BillingInterval>;

export const Handle = z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9](?:[a-z0-9_]*[a-z0-9])?$/);
export type Handle = z.infer<typeof Handle>;

export const User = z.object({
    id: z.uuid(),
    name: z.string().max(80),
    handle: Handle.nullable(),
    keyboard: Keyboard,
    weekly: z.boolean(),
    publicProfile: z.boolean(),
    plan: Plan,
    trialEndsAt: Timestamp.nullable(),
    createdAt: Timestamp,
});
export type User = z.infer<typeof User>;

export const ExerciseStart = z.object({
    exerciseId: ExerciseId,
    startedAt: Timestamp,
});
export type ExerciseStart = z.infer<typeof ExerciseStart>;

export const CompletionInput = z.object({
    exerciseId: ExerciseId,
    contentVersion: z.string().min(1).max(64),
    hintsUsed: z.int().min(0).max(100),
    seconds: z.int().min(0).max(86_400),
    firstTry: z.boolean(),
});
export type CompletionInput = z.infer<typeof CompletionInput>;

/** One finish of an exercise. The earliest one for an exercise is its badge. */
export const ExerciseCompletion = CompletionInput.extend({ finishedAt: Timestamp });
export type ExerciseCompletion = z.infer<typeof ExerciseCompletion>;

export const ProgressRecord = z.object({
    starts: z.array(ExerciseStart),
    completions: z.array(ExerciseCompletion),
});
export type ProgressRecord = z.infer<typeof ProgressRecord>;

export const BadgeKind = z.enum(["exercise", "unit", "course"]);
export type BadgeKind = z.infer<typeof BadgeKind>;

/** Exercise badges come from the first completion; unit and course badges are derived. */
export const BadgeAward = z.object({
    kind: BadgeKind,
    id: z.string().min(1),
    earnedAt: Timestamp,
    retired: z.boolean(),
});
export type BadgeAward = z.infer<typeof BadgeAward>;

/** Stripe subscription states, as Stripe names them. */
export const SubscriptionStatus = z.enum([
    "incomplete",
    "incomplete_expired",
    "trialing",
    "active",
    "past_due",
    "canceled",
    "unpaid",
    "paused",
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatus>;

export const Subscription = z.object({
    status: SubscriptionStatus,
    interval: BillingInterval,
    currentPeriodEnd: Timestamp,
    cancelAtPeriodEnd: z.boolean(),
});
export type Subscription = z.infer<typeof Subscription>;
