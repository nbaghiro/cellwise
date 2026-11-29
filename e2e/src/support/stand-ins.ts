import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import type { APIRequest, APIRequestContext, APIResponse, TestInfo } from "@playwright/test";
import { FIXED_NOW } from "./progress";
import type { CatalogOutline, Completion, LocalProgress } from "./progress";
import { API_ROUTES } from "./routes";

// The API side of the stand-ins in .docs/e2e-surfaces.md ("Stand-ins for third parties"): the
// auth and test routes the API serves when CELLWISE_STAND_INS=1, the headers it reads, the Stripe
// webhook signer, and the response shapes the platform journeys read. Every path works against the
// API directly and through the web app's /api proxy, so page.request shares the browser's cookie.

/** True when the API under test serves the stand-ins and the test routes. */
export const standInsOn = process.env["CELLWISE_STAND_INS"] === "1";

/**
 * Skips the current test, or every test in the current describe block, when the API runs without
 * stand-ins: a plain local run, or one against a deployed API.
 */
export function requireStandIns(): void {
    test.skip(!standInsOn, "Needs CELLWISE_STAND_INS=1 and Postgres (pnpm services:up)");
}

/** Auth routes the app calls; the stand-in accepts any email and the code 000000. */
export const AUTH_ROUTES = {
    signUp: "/api/v1/auth/sign-up",
    verify: "/api/v1/auth/verify",
    signIn: "/api/v1/auth/sign-in",
    signOut: "/api/v1/auth/sign-out",
    reset: "/api/v1/auth/reset",
    google: "/api/v1/auth/google",
} as const;

/** Routes that exist only with stand-ins on. */
export const TEST_ROUTES = {
    /**
     * POST AccountOptions plus email: signs the caller in, creating the account or, with reset,
     * replacing it. The options apply to an existing account too, so a journey can end a plan.
     */
    session: "/api/v1/test/session",
    /** POST a progress list: writes it into the caller's account, for personas. */
    progress: "/api/v1/test/progress",
    /** POST: ends the caller's session on the server, as an expiry would. */
    expire: "/api/v1/test/session/expire",
    /** GET: the migrations applied to the database the API is connected to, with their hashes. */
    db: "/api/v1/test/db",
    /** GET ?customer= or ?user=: what the Stripe stand-in recorded. */
    stripe: "/api/v1/test/stripe",
    /** GET ?request= or ?user=: events the Sentry stand-in captured from the API. */
    sentry: "/api/v1/test/sentry",
    /** GET ?to=: mail the stand-in mailer would have sent. */
    outbox: "/api/v1/test/outbox",
    /** POST: runs the weekly badge email job at the request's test time. */
    weekly: "/api/v1/test/jobs/weekly",
} as const;

/** Billing routes not yet in API_ROUTES. */
export const BILLING_ROUTES = {
    /** GET: the plan and subscription the billing page shows. */
    status: "/api/v1/billing",
    /** POST: starts the 14-day trial, once per account. */
    trial: "/api/v1/billing/trial",
} as const;

/** Headers the API reads with stand-ins on. */
export const TEST_HEADERS = {
    /** ISO time the API uses as now for this request. */
    now: "X-Cellwise-Test-Now",
    /** "db" answers as if the database were down; "throw" throws inside the handler. */
    fault: "X-Cellwise-Test-Fault",
    /** "on" runs the server re-check for this request. */
    recheck: "X-Cellwise-Test-Recheck",
    /** Content changes for this request: "add=<exercise id>" or "retire=<exercise id>". */
    content: "X-Cellwise-Test-Content",
} as const;

/** The code the auth stand-in accepts for every email. */
export const STAND_IN_CODE = "000000";

/** The webhook secret the API uses with stand-ins on. */
export const WEBHOOK_SECRET = process.env["CELLWISE_STRIPE_WEBHOOK_SECRET"] ?? "whsec_cellwise_e2e";

/** Exercises the platform journeys use, from the launch catalogue. */
export const IDS = {
    starterCourse: "starter",
    /** A course with Pro exercises in it. */
    proCourse: "core",
    starterUnit: "grid-basics",
    /** In the starter course, so free. */
    starterExercise: "grid-basics/cells-and-ranges",
    starterSecond: "grid-basics/moving-around",
    unit: "formulas",
    /** The first exercise of a unit outside the starter course: free. */
    firstOfUnit: "formulas/order-of-operations",
    /** Five steps, played by playLockIt in acct-helpers. Pro. */
    pro: "formulas/lock-it-with-dollar",
    proSecond: "formulas/mixed-references",
    fn: "SUMIFS",
} as const;

export type Plan = "free" | "pro";

/** The keyboard as the API speaks it; browser settings keep "win". */
export type Keyboard = "mac" | "windows";

export interface Me {
    id: string;
    email: string;
    name: string;
    /** Having a handle is what makes the profile public. */
    handle: string | null;
    keyboard: Keyboard;
    plan: "free" | "trial" | "pro";
    trialEndsAt: string | null;
    proUntil: string | null;
    createdAt: string;
    /** The weekly email switch, which arrives with ACCT-WEEKLY. */
    weekly?: boolean;
}

export interface CatalogExercise {
    id: string;
    title: string;
    format: string;
    level: "starter" | "core" | "stretch";
    minutes: number;
    free: boolean;
}

export interface Catalog {
    version: string;
    courses: { id: string; title: string; units: string[]; free: boolean }[];
    units: { slug: string; title: string; exercises: CatalogExercise[] }[];
}

export interface ExerciseBody {
    id: string;
    title: string;
    format: string;
    version: string;
    steps: unknown[];
}

/** One row per exercise opened: finishedAt is written once and never cleared. */
export type ServerProgress = { exerciseId: string; openedAt: string; finishedAt: string | null }[];

/** Exercise id to finish date, for the finished rows. */
export const doneOf = (p: ServerProgress): Record<string, string> =>
    Object.fromEntries(
        p.flatMap((e) => (e.finishedAt ? [[e.exerciseId, e.finishedAt] as const] : [])),
    );

/** Ids of the rows opened and not finished, sorted. */
export const openOf = (p: ServerProgress): string[] =>
    p
        .filter((e) => !e.finishedAt)
        .map((e) => e.exerciseId)
        .sort();

/** A progress state as the list the API stores, for seeding an account. */
export function toRecord(s: LocalProgress): ServerProgress {
    return [
        ...Object.entries(s.started).map(([exerciseId, t]) => ({
            exerciseId,
            openedAt: t,
            finishedAt: null,
        })),
        ...Object.entries(s.done).map(([exerciseId, d]) => ({
            exerciseId,
            openedAt: d.finishedAt,
            finishedAt: d.finishedAt,
        })),
    ];
}

export interface ServerBadges {
    exercises: { id: string; earnedAt: string; retired?: boolean }[];
    units: { slug: string; earnedAt: string }[];
    courses: { id: string; earnedAt: string }[];
}

export interface StripeRecord {
    checkouts: {
        id: string;
        url: string;
        mode: string;
        price: { interval: "month" | "year"; amount: number; currency: string };
        metadata: Record<string, string>;
    }[];
    portals: { id: string; url: string; customer: string; returnUrl: string }[];
    cancellations: { subscription: string; at: string }[];
}

export interface SentryEvent {
    release: string;
    request?: { id?: string; route?: string; url?: string };
    tags?: Record<string, string>;
    user?: Record<string, unknown>;
    exception?: unknown;
    extra?: Record<string, unknown>;
}

export interface Mail {
    to: string;
    subject: string;
    sentAt: string;
    text: string;
    links: string[];
}

/** A second, signed-out request context on the same server, for a second device or visitor. */
export async function freshContext(
    playwright: { request: APIRequest },
    info: TestInfo,
): Promise<APIRequestContext> {
    const baseURL = info.project.use.baseURL;
    return playwright.request.newContext(baseURL ? { baseURL } : {});
}

export async function json<T>(res: APIResponse): Promise<T> {
    return (await res.json()) as T;
}

/** A fixed email per test and project, so a rerun resets the same account. */
export function testEmail(info: TestInfo, tag = ""): string {
    const id = (info.title.split(" ")[0] ?? "test").toLowerCase();
    const suffix = tag ? `-${tag}` : "";
    return `${id}${suffix}.${info.project.name}@e2e.cellwise.test`;
}

export interface AccountOptions {
    name?: string;
    plan?: Plan;
    /** True when the account has used its trial. */
    trialUsed?: boolean;
    /** Gives the account a Stripe customer, as after a first Checkout. */
    customer?: boolean;
    /** Makes the profile public; leave it unset for a private account. */
    handle?: string;
    /** Sets an email password, so the journey can sign in through the form. */
    password?: string;
    keyboard?: Keyboard;
    /** Makes the account a teacher on Teams with one class and this many seats. */
    teams?: { seats: number };
    /**
     * Delete the account and create it again with a new id first. On by default, so reruns start
     * clean and event ids built from the account id never repeat.
     */
    reset?: boolean;
}

/** Signs the request context in through the stand-in, creating or resetting the account. */
export async function signInAs(
    request: APIRequestContext,
    email: string,
    options: AccountOptions = {},
): Promise<Me> {
    const res = await request.post(TEST_ROUTES.session, {
        data: { email, name: "Ada Lovelace", reset: true, ...options },
        headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
    });
    expect(res.status(), `stand-in session for ${email}`).toBe(200);
    return me(request);
}

/** Signs up through the real auth routes with the stand-in code. Returns the verify response. */
export async function signUpWithEmail(
    request: APIRequestContext,
    email: string,
    password: string,
    name = "Ada Lovelace",
): Promise<APIResponse> {
    const res = await request.post(AUTH_ROUTES.signUp, { data: { email, password, name } });
    expect(res.status(), "sign-up asks for the code").toBe(202);
    return request.post(AUTH_ROUTES.verify, { data: { email, code: STAND_IN_CODE } });
}

export async function me(request: APIRequestContext): Promise<Me> {
    const res = await request.get(API_ROUTES.me);
    expect(res.status(), "GET /api/v1/me").toBe(200);
    return json<Me>(res);
}

export async function catalog(request: APIRequestContext): Promise<Catalog> {
    const res = await request.get(API_ROUTES.catalog);
    expect(res.status(), "GET /api/v1/catalog").toBe(200);
    return json<Catalog>(res);
}

/** The outline personas are built from. */
export async function outline(request: APIRequestContext): Promise<CatalogOutline> {
    const { units } = await catalog(request);
    return { units: units.map((u) => ({ slug: u.slug, exercises: u.exercises.map((e) => e.id) })) };
}

/** Exercise, unit and course badges a progress state earns, counted as the app counts them. */
export function earnedFromCatalog(progress: LocalProgress, cat: Catalog): number {
    // An empty unit is never earned, as in the app and the API.
    const unitDone = (slug: string) => {
        const exercises = cat.units.find((u) => u.slug === slug)?.exercises ?? [];
        return exercises.length > 0 && exercises.every((e) => e.id in progress.done);
    };
    const known = new Set(cat.units.flatMap((u) => u.exercises.map((e) => e.id)));
    const exercises = Object.keys(progress.done).filter((id) => known.has(id)).length;
    const units = cat.units.filter((u) => unitDone(u.slug)).length;
    const courses = cat.courses.filter((c) => c.units.every(unitDone)).length;
    return exercises + units + courses;
}

export async function progress(request: APIRequestContext): Promise<ServerProgress> {
    const res = await request.get(API_ROUTES.progress);
    expect(res.status(), "GET /api/v1/progress").toBe(200);
    return json<ServerProgress>(res);
}

export async function fetchBadges(request: APIRequestContext): Promise<ServerBadges> {
    const res = await request.get(API_ROUTES.badges);
    expect(res.status(), "GET /api/v1/badges").toBe(200);
    return json<ServerBadges>(res);
}

export interface CompletionInput {
    sheet?: Record<string, string | number>;
    /** Server time of the completion, through the test clock header. */
    at?: Date;
    headers?: Record<string, string>;
}

/** Posts a completion as the app does when an exercise is finished. */
export async function complete(
    request: APIRequestContext,
    exercise: string,
    input: CompletionInput = {},
): Promise<APIResponse> {
    const { at = FIXED_NOW, headers = {}, sheet } = input;
    return request.post(API_ROUTES.completions, {
        data: { exerciseId: exercise, ...(sheet ? { sheet } : {}) },
        headers: { [TEST_HEADERS.now]: at.toISOString(), ...headers },
    });
}

/** A progress state with these exercises done, the first one earliest. */
export function doneState(ids: readonly string[], from: Date = FIXED_NOW): LocalProgress {
    const done: Record<string, Completion> = {};
    ids.forEach((id, i) => {
        done[id] = { finishedAt: daysAfter(from, i / 24).toISOString() };
    });
    return { version: 1, started: {}, done };
}

/** Writes a progress state into the signed-in account through the stand-in route. */
export async function seedAccount(
    request: APIRequestContext,
    state: LocalProgress,
): Promise<APIResponse> {
    return request.post(TEST_ROUTES.progress, {
        data: toRecord(state),
        headers: { [TEST_HEADERS.now]: FIXED_NOW.toISOString() },
    });
}

export async function stripeRecord(
    request: APIRequestContext,
    query: { user?: string; customer?: string },
): Promise<StripeRecord> {
    const res = await request.get(TEST_ROUTES.stripe, { params: query });
    expect(res.status()).toBe(200);
    return json<StripeRecord>(res);
}

export async function sentryEvents(
    request: APIRequestContext,
    query: { request?: string; user?: string },
): Promise<SentryEvent[]> {
    const res = await request.get(TEST_ROUTES.sentry, { params: query });
    expect(res.status()).toBe(200);
    return json<SentryEvent[]>(res);
}

export async function outbox(request: APIRequestContext, to: string): Promise<Mail[]> {
    const res = await request.get(TEST_ROUTES.outbox, { params: { to } });
    expect(res.status()).toBe(200);
    return json<Mail[]>(res);
}

export const daysAfter = (from: Date, days: number): Date =>
    new Date(from.getTime() + days * 86_400_000);

// Stripe webhooks.

export interface StripeEvent {
    id: string;
    type: string;
    created: number;
    data: { object: Record<string, unknown> };
}

const seconds = (at: Date) => Math.floor(at.getTime() / 1000);

/** The Stripe-Signature header for a body, as Stripe computes it. */
export function stripeSignature(body: string, at: Date = FIXED_NOW, secret = WEBHOOK_SECRET) {
    const t = seconds(at);
    const v1 = createHmac("sha256", secret)
        .update(`${String(t)}.${body}`)
        .digest("hex");
    return `t=${String(t)},v1=${v1}`;
}

/** Posts a signed event to the webhook, at the given server time. */
export async function postWebhook(
    request: APIRequestContext,
    event: StripeEvent,
    options: { at?: Date; signature?: string; headers?: Record<string, string> } = {},
): Promise<APIResponse> {
    const at = options.at ?? FIXED_NOW;
    const body = JSON.stringify(event);
    return request.post(API_ROUTES.webhook, {
        data: body,
        headers: {
            "Content-Type": "application/json",
            "Stripe-Signature": options.signature ?? stripeSignature(body, at),
            [TEST_HEADERS.now]: at.toISOString(),
            ...options.headers,
        },
    });
}

/** Ids Stripe would give this account's customer and subscription. */
export const customerOf = (user: Me) => `cus_${user.id}`;
export const subscriptionOf = (user: Me) => `sub_${user.id}`;

/** Every Cellwise object carries this, since the Stripe account is shared with other products. */
export const metadataFor = (user: Me) => ({ cellwise_user: user.id });

export function checkoutCompleted(
    id: string,
    user: Me,
    interval: "month" | "year" = "year",
    at: Date = FIXED_NOW,
): StripeEvent {
    return {
        id,
        type: "checkout.session.completed",
        created: seconds(at),
        data: {
            object: {
                id: `cs_${id}`,
                object: "checkout.session",
                mode: "subscription",
                client_reference_id: user.id,
                customer: customerOf(user),
                subscription: subscriptionOf(user),
                metadata: { ...metadataFor(user), cellwise_interval: interval },
            },
        },
    };
}

/**
 * A subscription event. Status "canceled" is sent as customer.subscription.deleted, which is how
 * Stripe reports a subscription that has ended; a cancel at the period end is an update with
 * status "active" and `cancelAtPeriodEnd`.
 */
export function subscriptionUpdated(
    id: string,
    user: Me,
    status: "active" | "trialing" | "past_due" | "canceled",
    periodEnd: Date,
    at: Date = FIXED_NOW,
    cancelAtPeriodEnd = false,
): StripeEvent {
    return {
        id,
        type:
            status === "canceled"
                ? "customer.subscription.deleted"
                : "customer.subscription.updated",
        created: seconds(at),
        data: {
            object: {
                id: subscriptionOf(user),
                object: "subscription",
                customer: customerOf(user),
                status,
                current_period_end: seconds(periodEnd),
                cancel_at_period_end: cancelAtPeriodEnd,
                metadata: metadataFor(user),
            },
        },
    };
}

/** An event for another product on the shared Stripe account: no cellwise_ metadata. */
export function foreignEvent(
    id: string,
    customer = "cus_other_product",
    at: Date = FIXED_NOW,
): StripeEvent {
    return {
        id,
        type: "checkout.session.completed",
        created: seconds(at),
        data: {
            object: {
                id: `cs_${id}`,
                object: "checkout.session",
                mode: "subscription",
                customer,
                subscription: "sub_other_product",
                metadata: { other_product_page: "p_1" },
            },
        },
    };
}
