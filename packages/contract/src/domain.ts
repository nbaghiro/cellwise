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

/** What the account can open right now. Worked out on read by `planOf`, never stored. */
export const Plan = z.enum(["free", "trial", "pro"]);
export type Plan = z.infer<typeof Plan>;

export const BillingInterval = z.enum(["month", "year"]);
export type BillingInterval = z.infer<typeof BillingInterval>;

/** What the billing page reads from GET /api/v1/billing. */
export const BillingStatus = z.object({
    plan: Plan,
    trialEndsAt: Timestamp.nullable(),
    /** True until the account has started its one trial. */
    trialAvailable: z.boolean(),
    proUntil: Timestamp.nullable(),
    /** A Stripe customer exists, so the portal can open. */
    customer: z.boolean(),
    /** The newest Cellwise subscription, read from Stripe when the page opens. */
    subscription: z
        .object({
            status: z.string(),
            periodEnd: Timestamp,
            cancelAtPeriodEnd: z.boolean(),
        })
        .nullable(),
});
export type BillingStatus = z.infer<typeof BillingStatus>;

/** POST /api/v1/billing/checkout and /portal: where to send the browser. */
export const BillingRedirect = z.object({ url: z.url() });
export type BillingRedirect = z.infer<typeof BillingRedirect>;

export const Handle = z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/);
export type Handle = z.infer<typeof Handle>;

/** The account as the API returns it. Email and name come from Neon Auth; the plan is derived. */
export const User = z.object({
    /** The Neon Auth user id. */
    id: z.string().min(1).max(128),
    email: z.email(),
    name: z.string().max(80),
    /** Having a handle means the public profile is on. */
    handle: Handle.nullable(),
    keyboard: Keyboard,
    plan: Plan,
    trialEndsAt: Timestamp.nullable(),
    proUntil: Timestamp.nullable(),
    createdAt: Timestamp,
});
export type User = z.infer<typeof User>;

/** A request that names one exercise: opening it, or finishing it. */
export const ExerciseRef = z.object({ exerciseId: ExerciseId });
export type ExerciseRef = z.infer<typeof ExerciseRef>;

/**
 * One person's progress on one exercise. `openedAt` is the last open; `finishedAt` is the first
 * finish, the badge's postmark date, or null while it isn't done.
 */
export const ExerciseProgress = z.object({
    exerciseId: ExerciseId,
    openedAt: Timestamp,
    finishedAt: Timestamp.nullable(),
});
export type ExerciseProgress = z.infer<typeof ExerciseProgress>;

/** At most one entry per exercise is kept; the catalogue has a few hundred. */
export const MAX_PROGRESS_ENTRIES = 2000;

/** Everything a person has opened or finished. Also the body of the browser progress merge. */
export const ProgressRecord = z.array(ExerciseProgress).max(MAX_PROGRESS_ENTRIES);
export type ProgressRecord = z.infer<typeof ProgressRecord>;

/**
 * GET /api/v1/badges. Exercise badges come from `finishedAt`; unit and course badges are derived.
 * A badge for an exercise the catalogue no longer has comes back marked retired.
 */
export const Badges = z.object({
    exercises: z.array(
        z.object({ id: ExerciseId, earnedAt: Timestamp, retired: z.literal(true).optional() }),
    ),
    units: z.array(z.object({ slug: z.string().min(1), earnedAt: Timestamp })),
    courses: z.array(z.object({ id: z.string().min(1), earnedAt: Timestamp })),
});
export type Badges = z.infer<typeof Badges>;

/** GET /api/v1/profiles/<handle>: a name and badges, and nothing else about the account. */
export const PublicProfile = z.object({
    name: z.string(),
    handle: Handle,
    badges: Badges,
});
export type PublicProfile = z.infer<typeof PublicProfile>;
