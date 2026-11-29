// Accounts: sign-up with an emailed code, sign-in with a password or Google, the session cookie,
// and /me. Identity (email, name, password) belongs to Neon Auth; the users table holds only what
// Cellwise needs. With stand-ins on, an in-memory provider replaces Neon Auth: it accepts the code
// 000000 for every email and serves its own Google consent page.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Handle, Keyboard, planOf, ProgressRecord, trialEndsAt } from "@cellwise/contract";
import type { User } from "@cellwise/contract";
import { mergeProgress, readProgress, users } from "@cellwise/db";
import type { Db, UserRow } from "@cellwise/db";
import { and, eq, like, ne, notInArray, sql } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import type { Config } from "./config";
import { ApiFailure, readJson } from "./errors";
import { clientIp, type Limiter } from "./limits";

// Context.

export interface Identity {
    readonly id: string;
    readonly email: string;
    readonly name: string;
}

export interface Session {
    readonly token: string;
    readonly identity: Identity;
}

export interface AccountDeps {
    readonly config: Config;
    /** Absent when the API runs without a database. */
    readonly store: Db | null;
    readonly auth: AuthProvider | null;
    readonly limiter: Limiter;
    /** Runs the server re-check on every completion. */
    readonly recheck: boolean;
    /** Runs before an account's rows are deleted, such as to cancel its subscription. */
    readonly beforeDelete: (user: UserRow) => Promise<void>;
    /** Runs after the stand-in test session sets up an account, so billing can match it. */
    readonly afterTestSession: (setup: TestSessionSetup) => void;
}

export interface TestSessionSetup {
    readonly row: UserRow;
    /** The account the reset replaced, if any. */
    readonly replaced: string | null;
    readonly now: Date;
}

export interface AppEnv {
    Variables: {
        requestId: string;
        /** The server's clock, or the test clock under stand-ins. */
        now: Date;
        session: () => Promise<Session | null>;
    };
}

export const SESSION_COOKIE = "cellwise_session";
const GOOGLE_STATE_COOKIE = "cellwise_google_state";
const GOOGLE_PATH = "/api/v1/auth/google";
const SESSION_DAYS = 30;
const TEST_NOW = "X-Cellwise-Test-Now";

/** Sets the clock and a lazy session lookup for every route below it. */
export function accountContext(deps: AccountDeps): MiddlewareHandler<AppEnv> {
    return async (c, next) => {
        c.set("now", requestNow(c, deps.config));
        let found: Promise<Session | null> | null = null;
        c.set("session", () => {
            found ??= lookUp(c, deps);
            return found;
        });
        await next();
    };
}

export function requestNow(c: Context, config: Config): Date {
    const header = config.standIns ? c.req.header(TEST_NOW) : undefined;
    const at = header ? new Date(header) : null;
    return at && !Number.isNaN(at.getTime()) ? at : new Date();
}

async function lookUp(c: Context, deps: AccountDeps): Promise<Session | null> {
    const token = getCookie(c, SESSION_COOKIE);
    if (!token || !deps.auth) return null;
    const identity = await deps.auth.session(token);
    return identity ? { token, identity } : null;
}

/** The signed-in account behind a request, read from the session cookie, for other routes. */
export function sessionReader(
    deps: AccountDeps,
): (c: Context) => Promise<{ userId: string; email: string } | null> {
    return async (c) => {
        const found = await lookUp(c, deps);
        return found ? { userId: found.identity.id, email: found.identity.email } : null;
    };
}

/** The signed-in session, or a 401. */
export async function requireSession(c: Context<AppEnv>): Promise<Session> {
    const session = await c.var.session();
    if (!session) throw new ApiFailure(401, "unauthorized");
    return session;
}

export function requireStore(deps: AccountDeps): Db {
    if (!deps.store) throw new ApiFailure(503, "server");
    return deps.store;
}

function requireAuth(deps: AccountDeps): AuthProvider {
    if (!deps.auth) throw new ApiFailure(503, "server");
    return deps.auth;
}

function startSession(c: Context, config: Config, token: string): void {
    setCookie(c, SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "Lax",
        secure: config.env === "production" || config.webOrigin.startsWith("https:"),
        path: "/",
        maxAge: SESSION_DAYS * 86_400,
    });
}

function endSession(c: Context): void {
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
}

// Accounts in Postgres.

/** Adds the account row on first sign-in. True when it was just made. */
async function ensureAccount(db: Db, id: string): Promise<boolean> {
    const made = await db
        .insert(users)
        .values({ id })
        .onConflictDoNothing({ target: users.id })
        .returning({ id: users.id });
    return made.length > 0;
}

async function accountRow(db: Db, id: string): Promise<UserRow> {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    if (!row) throw new ApiFailure(401, "unauthorized");
    return row;
}

export function toUser(row: UserRow, identity: Identity, now: Date): User {
    return {
        id: row.id,
        email: identity.email,
        name: identity.name,
        handle: row.handle,
        keyboard: row.keyboard,
        plan: planOf(row, now),
        trialEndsAt: trialEndsAt(row.trialStartedAt)?.toISOString() ?? null,
        proUntil: row.proUntil?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
    };
}

/** The signed-in account's row, made on first use. */
export async function currentAccount(
    c: Context<AppEnv>,
    deps: AccountDeps,
): Promise<{ session: Session; row: UserRow }> {
    const session = await requireSession(c);
    const db = requireStore(deps);
    await ensureAccount(db, session.identity.id);
    return { session, row: await accountRow(db, session.identity.id) };
}

const isUniqueViolation = (err: unknown): boolean => {
    const cause = err instanceof Error && "cause" in err ? err.cause : err;
    return typeof cause === "object" && cause !== null && "code" in cause && cause.code === "23505";
};

// The identity provider.

export type SignUpResult = "code" | "sign-in";

export interface Signed {
    readonly identity: Identity;
    readonly token: string;
}

export interface AuthProvider {
    /** Sends a code, or answers "sign-in" when the email already has an account. */
    signUp(input: { email: string; password: string; name: string }): Promise<SignUpResult>;
    verify(email: string, code: string): Promise<Signed | null>;
    signIn(email: string, password: string): Promise<Signed | null>;
    /** Sends a reset code when the email has an account; says nothing either way. */
    requestReset(email: string): Promise<void>;
    confirmReset(email: string, code: string, password: string): Promise<Signed | null>;
    signOut(token: string): Promise<void>;
    session(token: string): Promise<Identity | null>;
    rename(session: Session, name: string): Promise<void>;
    remove(session: Session): Promise<void>;
    /** The name another account shows on its public profile. */
    publicName(id: string): Promise<string | null>;
    /**
     * Where Continue with Google goes. `back` is the callback that finishes the sign-in, and
     * `state` must come back to it unchanged.
     */
    googleStart(
        c: Context,
        back: string,
        returnTo: string,
        state: string,
    ): Response | Promise<Response>;
    /** Finishes a Google sign-in from the callback, or null when it was cancelled. */
    googleFinish(c: Context): Promise<Signed | null>;
}

export const PASSWORD_MIN = 8;
export const STAND_IN_CODE = "000000";

const normal = (email: string) => email.trim().toLowerCase();

function hashPassword(password: string): string {
    const salt = randomBytes(16);
    return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

function passwordMatches(password: string, stored: string | null): boolean {
    const [salt, hash] = (stored ?? "").split(":");
    if (!salt || !hash) return false;
    const actual = scryptSync(password, Buffer.from(salt, "hex"), 32);
    return timingSafeEqual(actual, Buffer.from(hash, "hex"));
}

interface StandInUser {
    id: string;
    email: string;
    name: string;
    password: string | null;
}

/** Neon Auth for tests and CI: any email, no mail sent, and the code 000000. */
export class StandInAuth implements AuthProvider {
    private readonly byId = new Map<string, StandInUser>();
    private readonly sessions = new Map<string, string>();
    private readonly signUps = new Map<string, { name: string; password: string }>();

    private find(email: string): StandInUser | undefined {
        const key = normal(email);
        return [...this.byId.values()].find((u) => u.email === key);
    }

    private open(user: StandInUser): Signed {
        const token = randomBytes(24).toString("base64url");
        this.sessions.set(token, user.id);
        return { token, identity: { id: user.id, email: user.email, name: user.name } };
    }

    private create(email: string, name: string, password: string | null): StandInUser {
        const user = {
            id: `u_${randomBytes(9).toString("hex")}`,
            email: normal(email),
            name,
            password,
        };
        this.byId.set(user.id, user);
        return user;
    }

    signUp(input: { email: string; password: string; name: string }): Promise<SignUpResult> {
        if (this.find(input.email)) return Promise.resolve("sign-in");
        this.signUps.set(normal(input.email), {
            name: input.name,
            password: hashPassword(input.password),
        });
        return Promise.resolve("code");
    }

    verify(email: string, code: string): Promise<Signed | null> {
        const pending = this.signUps.get(normal(email));
        if (!pending || code !== STAND_IN_CODE) return Promise.resolve(null);
        this.signUps.delete(normal(email));
        const user = this.find(email) ?? this.create(email, pending.name, pending.password);
        return Promise.resolve(this.open(user));
    }

    signIn(email: string, password: string): Promise<Signed | null> {
        const user = this.find(email);
        const ok = user && passwordMatches(password, user.password);
        return Promise.resolve(user && ok ? this.open(user) : null);
    }

    requestReset(): Promise<void> {
        return Promise.resolve();
    }

    confirmReset(email: string, code: string, password: string): Promise<Signed | null> {
        const user = this.find(email);
        if (!user || code !== STAND_IN_CODE) return Promise.resolve(null);
        user.password = hashPassword(password);
        for (const [token, id] of this.sessions) if (id === user.id) this.sessions.delete(token);
        return Promise.resolve(this.open(user));
    }

    signOut(token: string): Promise<void> {
        this.sessions.delete(token);
        return Promise.resolve();
    }

    session(token: string): Promise<Identity | null> {
        const user = this.byId.get(this.sessions.get(token) ?? "");
        return Promise.resolve(user ? { id: user.id, email: user.email, name: user.name } : null);
    }

    rename(session: Session, name: string): Promise<void> {
        const user = this.byId.get(session.identity.id);
        if (user) user.name = name;
        return Promise.resolve();
    }

    remove(session: Session): Promise<void> {
        this.forget(session.identity.id);
        return Promise.resolve();
    }

    publicName(id: string): Promise<string | null> {
        return Promise.resolve(this.byId.get(id)?.name ?? null);
    }

    googleStart(c: Context, back: string, returnTo: string, state: string): Response {
        return c.html(consentPage(back, returnTo, state));
    }

    async googleFinish(c: Context): Promise<Signed | null> {
        const form = await c.req.parseBody();
        const email = typeof form["email"] === "string" ? form["email"] : "";
        const name = typeof form["name"] === "string" ? form["name"].trim() : "";
        if (form["choice"] !== "approve" || !z.email().safeParse(email).success) return null;
        const user = this.find(email) ?? this.create(email, name || email, null);
        return this.open(user);
    }

    // Test routes only.

    forget(id: string): void {
        this.byId.delete(id);
        for (const [token, owner] of this.sessions) if (owner === id) this.sessions.delete(token);
    }

    /** Ids of the users this process knows. */
    knownIds(): string[] {
        return [...this.byId.keys()];
    }

    /** Signs an email in, creating the user or, with reset, replacing it. */
    testSession(email: string, opts: { name?: string; password?: string; reset: boolean }) {
        const existing = this.find(email);
        if (existing && opts.reset) this.forget(existing.id);
        const user =
            (opts.reset ? undefined : existing) ??
            this.create(email, opts.name ?? "Ada Lovelace", null);
        if (opts.name !== undefined) user.name = opts.name;
        if (opts.password !== undefined) user.password = hashPassword(opts.password);
        return { signed: this.open(user), replaced: opts.reset ? (existing?.id ?? null) : null };
    }
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${String(ch.charCodeAt(0))};`);

/** The stand-in's page in place of Google's consent screen. */
function consentPage(back: string, returnTo: string, state: string): string {
    return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Google sign-in (stand-in)</title><link rel="icon" href="data:,">
<style>body{font:16px system-ui,sans-serif;max-width:360px;margin:64px auto;padding:0 16px}
label{display:block;margin:12px 0 4px}input{width:100%;padding:8px;box-sizing:border-box}
.row{display:flex;gap:8px;margin-top:20px}button{padding:8px 16px}</style></head>
<body><h1>Sign in with Google</h1><p>This page stands in for Google in tests.</p>
<form method="post" action="${escapeHtml(back)}">
<input type="hidden" name="return" value="${escapeHtml(returnTo)}">
<input type="hidden" name="state" value="${escapeHtml(state)}">
<label for="g-email">Email</label><input id="g-email" name="email" type="email" required>
<label for="g-name">Name</label><input id="g-name" name="name">
<div class="row"><button name="choice" value="approve">Approve</button>
<button name="choice" value="cancel" formnovalidate>Cancel</button></div>
</form></body></html>`;
}

/**
 * Neon Auth, which serves Better Auth's HTTP API. The API calls it server to server and keeps
 * Neon's session token in its own cookie. Not yet run against a live Neon Auth project.
 */
export class NeonAuth implements AuthProvider {
    private readonly cache = new Map<string, { identity: Identity | null; until: number }>();

    private readonly base: string;
    /** Reads a user's name from the tables Neon Auth keeps in the project's database. */
    private readonly names: (id: string) => Promise<string | null>;

    constructor(base: string, names: (id: string) => Promise<string | null>) {
        this.base = base;
        this.names = names;
    }

    private async call(
        path: string,
        body: unknown,
        token?: string,
    ): Promise<{ status: number; json: unknown; token: string | null }> {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch(`${this.base}${path}`, {
            method: body === undefined ? "GET" : "POST",
            headers,
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        const text = await res.text();
        let json: unknown;
        try {
            json = text ? JSON.parse(text) : null;
        } catch {
            json = null;
        }
        return { status: res.status, json, token: res.headers.get("set-auth-token") };
    }

    private signed(res: { status: number; json: unknown; token: string | null }): Signed | null {
        const user = z
            .object({ user: z.object({ id: z.string(), email: z.string(), name: z.string() }) })
            .safeParse(res.json);
        const token =
            res.token ?? z.object({ token: z.string() }).safeParse(res.json).data?.token ?? null;
        if (res.status >= 300 || !user.success || !token) return null;
        return { token, identity: user.data.user };
    }

    async signUp(input: { email: string; password: string; name: string }) {
        const res = await this.call("/sign-up/email", input);
        if (res.status === 422 || res.status === 409) return "sign-in" as const;
        if (res.status >= 300) throw new Error(`Neon Auth sign-up failed (${String(res.status)})`);
        await this.call("/email-otp/send-verification-otp", {
            email: input.email,
            type: "email-verification",
        });
        return "code" as const;
    }

    async verify(email: string, code: string) {
        return this.signed(await this.call("/email-otp/verify-email", { email, otp: code }));
    }

    async signIn(email: string, password: string) {
        return this.signed(await this.call("/sign-in/email", { email, password }));
    }

    async requestReset(email: string) {
        await this.call("/email-otp/send-verification-otp", { email, type: "forget-password" });
    }

    async confirmReset(email: string, code: string, password: string) {
        const res = await this.call("/email-otp/reset-password", { email, otp: code, password });
        if (res.status >= 300) return null;
        return this.signIn(email, password);
    }

    async signOut(token: string) {
        this.cache.delete(token);
        await this.call("/sign-out", {}, token);
    }

    async session(token: string): Promise<Identity | null> {
        const hit = this.cache.get(token);
        if (hit && hit.until > Date.now()) return hit.identity;
        const res = await this.call("/get-session", undefined, token);
        const parsed = z
            .object({ user: z.object({ id: z.string(), email: z.string(), name: z.string() }) })
            .safeParse(res.json);
        const identity = res.status < 300 && parsed.success ? parsed.data.user : null;
        this.cache.set(token, { identity, until: Date.now() + 30_000 });
        return identity;
    }

    async rename(session: Session, name: string) {
        this.cache.delete(session.token);
        await this.call("/update-user", { name }, session.token);
    }

    async remove(session: Session) {
        this.cache.delete(session.token);
        await this.call("/delete-user", {}, session.token);
    }

    publicName(id: string) {
        return this.names(id);
    }

    async googleStart(c: Context, back: string, returnTo: string, state: string) {
        const query = new URLSearchParams({ return: returnTo, state });
        const callbackURL = `${back}?${query.toString()}`;
        const res = await this.call("/sign-in/social", { provider: "google", callbackURL });
        const url = z.object({ url: z.url() }).safeParse(res.json).data?.url;
        if (!url) throw new Error("Neon Auth gave no Google URL");
        return c.redirect(url, 302);
    }

    async googleFinish(c: Context) {
        const token = c.req.query("token");
        if (!token) return null;
        const res = await this.call("/one-time-token/verify", { token });
        return this.signed(res);
    }
}

export class AuthConfigError extends Error {
    override name = "AuthConfigError";
}

/** Neon Auth from NEON_AUTH_URL, the stand-in under stand-ins, or none outside production. */
export function authFromEnv(
    config: Config,
    env: Record<string, string | undefined>,
    db: Db | null,
): AuthProvider | null {
    if (config.standIns) return new StandInAuth();
    const url = env["NEON_AUTH_URL"];
    if (!url && config.env === "production")
        throw new AuthConfigError("Production needs NEON_AUTH_URL.");
    if (!url) return null;
    return new NeonAuth(url.replace(/\/+$/, ""), async (id) => {
        if (!db) return null;
        const rows = await db.execute<{ name: string | null }>(
            sql`select name from neon_auth."user" where id = ${id}`,
        );
        return rows[0]?.name ?? null;
    });
}

// Routes.

const Email = z.email().max(254);
const Password = z
    .string()
    .min(PASSWORD_MIN, `Use at least ${String(PASSWORD_MIN)} characters.`)
    .max(200);
const Name = z.string().trim().min(1).max(80);
const Code = z.string().trim().min(1).max(12);

const SignUpBody = z.object({ email: Email, password: Password, name: Name });
const VerifyBody = z.object({ email: Email, code: Code });
const SignInBody = z.object({ email: Email, password: z.string().min(1).max(200) });
const ResetBody = z.union([
    z.object({ email: Email, code: Code, password: Password }),
    z.object({ email: Email }),
]);

const codeMismatch = () =>
    new ApiFailure(400, "invalid", [{ path: ["code"], message: "That code didn't match." }]);

const sameText = (a: string, b: string): boolean => {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
};

/** A path in the app to come back to, never another site. */
const safeReturn = (value: unknown): string =>
    typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";

export function authRoutes(deps: AccountDeps) {
    const app = new Hono<AppEnv>();
    app.use(accountContext(deps));

    // Every attempt counts against the address, and against the address and email together.
    const limit = (c: Context<AppEnv>, email?: string) => {
        const ip = clientIp(c);
        if (email) deps.limiter.hit(c, "auth-email", `${ip}|${normal(email)}`);
        else deps.limiter.hit(c, "auth-ip", ip);
    };

    const signedIn = async (c: Context<AppEnv>, signed: Signed) => {
        const db = requireStore(deps);
        const created = await ensureAccount(db, signed.identity.id);
        startSession(c, deps.config, signed.token);
        const row = await accountRow(db, signed.identity.id);
        return c.json({ user: toUser(row, signed.identity, c.var.now), created });
    };

    app.post("/sign-up", async (c) => {
        limit(c);
        const body = await readJson(c, SignUpBody);
        limit(c, body.email);
        const next = await requireAuth(deps).signUp(body);
        return c.json({ next }, 202);
    });

    app.post("/verify", async (c) => {
        limit(c);
        const body = await readJson(c, VerifyBody);
        limit(c, body.email);
        const signed = await requireAuth(deps).verify(body.email, body.code);
        if (!signed) throw codeMismatch();
        return signedIn(c, signed);
    });

    app.post("/sign-in", async (c) => {
        limit(c);
        const body = await readJson(c, SignInBody);
        limit(c, body.email);
        const signed = await requireAuth(deps).signIn(body.email, body.password);
        if (!signed) throw new ApiFailure(401, "unauthorized");
        return signedIn(c, signed);
    });

    app.post("/reset", async (c) => {
        limit(c);
        const body = await readJson(c, ResetBody);
        limit(c, body.email);
        const auth = requireAuth(deps);
        if (!("code" in body)) {
            await auth.requestReset(body.email);
            return c.json({ next: "code" }, 202);
        }
        const signed = await auth.confirmReset(body.email, body.code, body.password);
        if (!signed) throw codeMismatch();
        return signedIn(c, signed);
    });

    app.post("/sign-out", async (c) => {
        const session = await c.var.session();
        if (session) await requireAuth(deps).signOut(session.token);
        endSession(c);
        return c.body(null, 204);
    });

    // The app's look at who is signed in. It answers 200 either way, so a signed-out visit doesn't
    // log a failed request; `expired` says a session cookie came that no longer signs anyone in.
    app.get("/session", async (c) => {
        c.header("Cache-Control", "no-store");
        const session = await c.var.session();
        if (!session) {
            const expired = getCookie(c, SESSION_COOKIE) !== undefined;
            if (expired) endSession(c);
            return c.json({ user: null, expired });
        }
        const db = requireStore(deps);
        await ensureAccount(db, session.identity.id);
        const row = await accountRow(db, session.identity.id);
        return c.json({ user: toUser(row, session.identity, c.var.now), expired: false });
    });

    // The app reaches the API at its own origin, under /api, so the cookie lands where it reads it.
    const back = `${deps.config.webOrigin}/api/v1/auth/google/callback`;

    // A state value in a short-lived cookie and in the callback ties the callback to a sign-in this
    // browser started, so a link carrying someone else's token can't sign a visitor in.
    app.get("/google", (c) => {
        const auth = requireAuth(deps);
        const state = randomBytes(18).toString("base64url");
        setCookie(c, GOOGLE_STATE_COOKIE, state, {
            httpOnly: true,
            sameSite: "Lax",
            secure: deps.config.env === "production" || deps.config.webOrigin.startsWith("https:"),
            path: GOOGLE_PATH,
            maxAge: 600,
        });
        return auth.googleStart(c, back, safeReturn(c.req.query("return")), state);
    });

    const finishGoogle = async (c: Context<AppEnv>) => {
        limit(c);
        const auth = requireAuth(deps);
        const form = c.req.method === "POST" ? await c.req.parseBody() : {};
        const returnTo = safeReturn(form["return"] ?? c.req.query("return"));
        const sent = form["state"] ?? c.req.query("state");
        const expected = getCookie(c, GOOGLE_STATE_COOKIE);
        deleteCookie(c, GOOGLE_STATE_COOKIE, { path: GOOGLE_PATH });
        // Every way back goes through the app's auth pages, carrying where the person was going.
        const back = (path: string, extra: Record<string, string>) => {
            const params = new URLSearchParams(extra);
            if (returnTo !== "/") params.set("return", returnTo);
            const query = params.toString();
            return c.redirect(`${deps.config.webOrigin}${path}${query ? `?${query}` : ""}`, 303);
        };
        if (!expected || typeof sent !== "string" || !sameText(sent, expected))
            return back("/sign-in", { google: "failed" });
        const signed = await auth.googleFinish(c);
        if (!signed) return back("/sign-in", { google: "cancelled" });
        await ensureAccount(requireStore(deps), signed.identity.id);
        startSession(c, deps.config, signed.token);
        return back("/auth/google", {});
    };
    app.post("/google/callback", finishGoogle);
    app.get("/google/callback", finishGoogle);

    return app;
}

const MeChange = z
    .object({ name: Name, keyboard: Keyboard, handle: Handle.nullable() })
    .partial()
    .strict();

export function meRoutes(deps: AccountDeps) {
    const app = new Hono<AppEnv>();
    app.use(accountContext(deps));

    app.get("/", async (c) => {
        const { session, row } = await currentAccount(c, deps);
        return c.json(toUser(row, session.identity, c.var.now));
    });

    app.patch("/", async (c) => {
        const { session, row } = await currentAccount(c, deps);
        const change = await readJson(c, MeChange);
        const db = requireStore(deps);
        const set: Partial<Pick<UserRow, "keyboard" | "handle">> = {};
        if (change.keyboard !== undefined) set.keyboard = change.keyboard;
        if (change.handle !== undefined) set.handle = change.handle;
        let next = row;
        if (Object.keys(set).length > 0) {
            try {
                const [updated] = await db
                    .update(users)
                    .set(set)
                    .where(eq(users.id, row.id))
                    .returning();
                next = updated ?? row;
            } catch (err) {
                if (isUniqueViolation(err)) throw new ApiFailure(409, "conflict");
                throw err;
            }
        }
        let identity = session.identity;
        if (change.name !== undefined && change.name !== identity.name) {
            await requireAuth(deps).rename(session, change.name);
            identity = { ...identity, name: change.name };
        }
        return c.json(toUser(next, identity, c.var.now));
    });

    app.delete("/", async (c) => {
        const { session, row } = await currentAccount(c, deps);
        await deps.beforeDelete(row);
        await requireStore(deps).delete(users).where(eq(users.id, row.id));
        await requireAuth(deps).remove(session);
        endSession(c);
        return c.body(null, 204);
    });

    return app;
}

// Test routes, served only with stand-ins on.

const TestSession = z.object({
    email: Email,
    name: Name.optional(),
    password: z.string().min(1).optional(),
    plan: z.enum(["free", "pro"]).optional(),
    trialUsed: z.boolean().optional(),
    customer: z.boolean().optional(),
    handle: Handle.optional(),
    keyboard: Keyboard.optional(),
    teams: z.object({ seats: z.int().positive() }).optional(),
    reset: z.boolean().default(true),
});

const DAY_MS = 86_400_000;

export function authTestRoutes(deps: AccountDeps) {
    const app = new Hono<AppEnv>();
    app.use(accountContext(deps));

    // The stand-in keeps identities in memory, so rows an earlier process made can never sign in
    // again, yet they still hold handles. They go once, before this process's first test session.
    let purged: Promise<void> | null = null;
    const purgeOrphans = (db: Db, auth: StandInAuth) =>
        (purged ??= db
            .delete(users)
            .where(and(like(users.id, "u\\_%"), notInArray(users.id, ["", ...auth.knownIds()])))
            .then(() => undefined));

    app.post("/session", async (c) => {
        const auth = deps.auth;
        if (!(auth instanceof StandInAuth)) throw new ApiFailure(404, "not_found");
        const body = await readJson(c, TestSession);
        const db = requireStore(deps);
        await purgeOrphans(db, auth);
        const { signed, replaced } = auth.testSession(body.email, {
            reset: body.reset,
            ...(body.name === undefined ? {} : { name: body.name }),
            ...(body.password === undefined ? {} : { password: body.password }),
        });
        if (replaced) await db.delete(users).where(eq(users.id, replaced));
        const id = signed.identity.id;
        await ensureAccount(db, id);
        const now = c.var.now;
        const set: Partial<UserRow> = {};
        if (body.keyboard) set.keyboard = body.keyboard;
        if (body.plan === "pro") set.proUntil = new Date(now.getTime() + 30 * DAY_MS);
        if (body.plan === "free") set.proUntil = null;
        if (body.trialUsed) set.trialStartedAt = new Date(now.getTime() - 30 * DAY_MS);
        if (body.customer) set.stripeCustomerId = `cus_${id}`;
        if (body.handle) {
            await db
                .update(users)
                .set({ handle: null })
                .where(and(eq(users.handle, body.handle), ne(users.id, id)));
            set.handle = body.handle;
        }
        if (Object.keys(set).length > 0) await db.update(users).set(set).where(eq(users.id, id));
        const row = await accountRow(db, id);
        deps.afterTestSession({ row, replaced, now });
        startSession(c, deps.config, signed.token);
        return c.json(toUser(row, signed.identity, now));
    });

    // Writes a progress record straight into the caller's account, so journeys can start from a
    // persona. Known and retired ids alike, with no plan check.
    app.post("/progress", async (c) => {
        const { row } = await currentAccount(c, deps);
        const record = await readJson(c, ProgressRecord);
        const db = requireStore(deps);
        if (record.length > 0) await mergeProgress(db, row.id, record, c.var.now);
        return c.json(await readProgress(db, row.id));
    });

    app.post("/session/expire", async (c) => {
        const session = await c.var.session();
        if (session) await requireAuth(deps).signOut(session.token);
        return c.json({ ok: true });
    });

    return app;
}
