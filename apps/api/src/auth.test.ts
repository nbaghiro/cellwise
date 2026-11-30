// The accounts suite runs against a real Postgres when CELLWISE_TEST_DATABASE_URL is set, in a
// database of its own that it creates, migrates and drops. The Neon Auth suite fakes Neon's server.
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDb, MIGRATIONS_FOLDER } from "@cellwise/db";
import type { DbHandle } from "@cellwise/db";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { Hono } from "hono";
import postgres from "postgres";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app";
import { AuthUnavailable, authFromConfig, NeonAuth, StandInAuth } from "./auth";
import { loadConfig } from "./config";
import { silent } from "./log";
import type { LogEntry } from "./log";

const serverUrl = process.env["CELLWISE_TEST_DATABASE_URL"];
const WEB = "http://localhost:8142";
const NOW = "2026-11-20T10:00:00.000Z";

/** The stand-in, but able to act like Neon keeping a deleted account's sign-in. */
class KeepingAuth extends StandInAuth {
    keep = false;

    override async remove(session: Parameters<StandInAuth["remove"]>[0]) {
        const gone = await super.remove(session);
        return gone && !this.keep;
    }
}

describe.skipIf(!serverUrl)("accounts and progress in Postgres", () => {
    const base = new URL(serverUrl ?? "postgres://localhost/unused");
    const name = `cellwise_api_t${randomBytes(4).toString("hex")}`;
    const admin = postgres(base.toString(), { max: 1, onnotice: () => undefined });
    let handle: DbHandle | undefined;
    let app: ReturnType<typeof createApp>;
    const auth = new KeepingAuth();
    const reported: { err: unknown; route: string; userId: string | null }[] = [];

    beforeAll(async () => {
        await admin.unsafe(`create database "${name}"`);
        const url = new URL(base);
        url.pathname = `/${name}`;
        handle = createDb(url.toString(), { max: 4 });
        await migrate(handle.db, { migrationsFolder: MIGRATIONS_FOLDER });
        app = createApp({
            config: loadConfig({ WEB_URL: WEB, CELLWISE_STAND_INS: "1" }),
            db: handle,
            auth,
            log: silent,
            report: (err, context) => reported.push({ err, ...context }),
        });
    });

    afterAll(async () => {
        await handle?.close();
        await admin.unsafe(`drop database if exists "${name}" with (force)`);
        await admin.end({ timeout: 5 });
    });

    /** A cookie jar of one: the session cookie the last sign-in set. */
    function client() {
        let cookie = "";
        const call = async (method: string, path: string, body?: unknown) => {
            const headers: Record<string, string> = { "X-Cellwise-Test-Now": NOW, Cookie: cookie };
            if (body !== undefined) headers["Content-Type"] = "application/json";
            const res = await app.request(path, {
                method,
                headers,
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            });
            const set = /cellwise_session=([^;]*)/.exec(res.headers.get("set-cookie") ?? "");
            if (set) cookie = `cellwise_session=${set[1] ?? ""}`;
            return res;
        };
        return call;
    }

    it("signs up with the code, and refuses a wrong one", async () => {
        const call = client();
        const body = { email: "ada@example.test", password: "correct horse 9", name: "Ada" };
        expect((await call("POST", "/api/v1/auth/sign-up", body)).status).toBe(202);
        const wrong = await call("POST", "/api/v1/auth/verify", { email: body.email, code: "1" });
        expect(wrong.status).toBe(400);
        const res = await call("POST", "/api/v1/auth/verify", {
            email: body.email,
            code: "000000",
        });
        expect(res.status).toBe(200);
        expect(res.headers.get("set-cookie")).toMatch(/HttpOnly.*SameSite=Lax/i);
        expect(await res.json()).toMatchObject({ created: true, user: { name: "Ada" } });
        const again = await call("POST", "/api/v1/auth/sign-up", body);
        expect(await again.json()).toEqual({ next: "sign-in" });
    });

    it("answers a wrong password and an unknown email the same way", async () => {
        const call = client();
        const known = { email: "ada@example.test", password: "nope nope" };
        const unknown = { email: "nobody@example.test", password: "nope nope" };
        const a = await call("POST", "/api/v1/auth/sign-in", known);
        const b = await call("POST", "/api/v1/auth/sign-in", unknown);
        expect([a.status, b.status]).toEqual([401, 401]);
        expect(await a.json()).toEqual(await b.json());
    });

    it("keeps the earlier finish when a queued completion arrives late", async () => {
        const call = client();
        await call("POST", "/api/v1/auth/sign-in", {
            email: "ada@example.test",
            password: "correct horse 9",
        });
        const id = "formulas/order-of-operations";
        const queued = "2026-11-01T00:00:00.000Z";
        expect(
            (await call("POST", "/api/v1/progress/completions", { exerciseId: id })).status,
        ).toBe(201);
        const late = await call("POST", "/api/v1/progress/completions", {
            exerciseId: id,
            at: queued,
        });
        expect(await late.json()).toEqual({ exerciseId: id, openedAt: NOW, finishedAt: queued });
        const ahead = await call("POST", "/api/v1/progress/starts", {
            exerciseId: "formulas/comparing-values",
            at: "2027-01-01T00:00:00.000Z",
        });
        expect(await ahead.json()).toMatchObject({ openedAt: NOW });
        const badges = await call("GET", "/api/v1/badges");
        expect(await badges.json()).toEqual({
            exercises: [{ id, earnedAt: queued }],
            units: [],
            courses: [],
        });
    });

    it("refuses a Pro completion on Free", async () => {
        const call = client();
        await call("POST", "/api/v1/test/session", { email: "free@example.test", plan: "free" });
        const res = await call("POST", "/api/v1/progress/completions", {
            exerciseId: "formulas/lock-it-with-dollar",
        });
        expect(res.status).toBe(403);
        expect(await res.json()).toEqual({ error: "plan_required" });
    });

    it("signs in with Google only from a sign-in this browser started", async () => {
        const start = await app.request("/api/v1/auth/google?return=/billing");
        const state = /cellwise_google_state=([^;]*)/.exec(start.headers.get("set-cookie") ?? "");
        expect(state?.[1]).toBeTruthy();
        const form = (extra: Record<string, string>) =>
            new URLSearchParams({ email: "g@example.test", choice: "approve", ...extra });
        const forged = await app.request("/api/v1/auth/google/callback", {
            method: "POST",
            body: form({ return: "/", state: state?.[1] ?? "" }),
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
        });
        expect(forged.headers.get("location")).toBe(`${WEB}/sign-in?google=failed`);
        expect(forged.headers.get("set-cookie") ?? "").not.toMatch(/cellwise_session=[^;]/);
        const ok = await app.request("/api/v1/auth/google/callback", {
            method: "POST",
            body: form({ return: "/billing", state: state?.[1] ?? "" }),
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Cookie: `cellwise_google_state=${state?.[1] ?? ""}`,
            },
        });
        expect(ok.headers.get("location")).toBe(`${WEB}/auth/google?return=%2Fbilling`);
        expect(ok.headers.get("set-cookie") ?? "").toMatch(/cellwise_session=[^;]+/);
    });

    it("saves settings, refuses a taken handle, and deletes the account", async () => {
        const owner = client();
        await owner("POST", "/api/v1/test/session", { email: "o@example.test", handle: "owner" });
        const call = client();
        await call("POST", "/api/v1/test/session", { email: "b@example.test" });
        const saved = await call("PATCH", "/api/v1/me", { name: "Bea", keyboard: "windows" });
        expect(await saved.json()).toMatchObject({ name: "Bea", keyboard: "windows" });
        expect((await call("PATCH", "/api/v1/me", { handle: "owner" })).status).toBe(409);
        expect((await call("PATCH", "/api/v1/me", { keyboard: "linux" })).status).toBe(400);

        const profile = await call("GET", "/api/v1/profiles/owner");
        expect(await profile.json()).toMatchObject({ handle: "owner", name: "Ada Lovelace" });
        expect(
            JSON.stringify(await (await call("GET", "/api/v1/profiles/owner")).json()),
        ).not.toContain("o@example.test");

        expect((await call("DELETE", "/api/v1/me")).status).toBe(204);
        expect((await call("GET", "/api/v1/me")).status).toBe(401);
        expect(reported).toEqual([]);
    });

    it("reports a deletion that left the sign-in behind", async () => {
        const call = client();
        const me = await call("POST", "/api/v1/test/session", { email: "k@example.test" });
        const user = (await me.json()) as { id: string };
        auth.keep = true;
        try {
            expect((await call("DELETE", "/api/v1/me")).status).toBe(204);
        } finally {
            auth.keep = false;
        }
        expect(reported).toMatchObject([
            {
                err: { name: "SignInKept" },
                route: "/api/v1/me",
                userId: user.id,
            },
        ]);
    });

    it("refuses a state change from another site's page", async () => {
        const res = await app.request("/api/v1/progress/starts", {
            method: "POST",
            headers: { Origin: "https://elsewhere.example", "Content-Type": "application/json" },
            body: JSON.stringify({ exerciseId: "formulas/order-of-operations" }),
        });
        expect(res.status).toBe(403);
    });
});

// A stand-in for the Neon Auth server behind the SDK, answering the requests the SDK makes.
const NEON = "https://ep-test.neonauth.test/neondb/auth";
const APP = "https://app.cellwise.test";
const CODE = "123456";
const SESSION_NAME = "__Secure-neon-auth.session_token";
const CHALLENGE_NAME = "__Secure-neon-auth.session_challenge";

interface NeonRequest {
    path: string;
    method: string;
    query: URLSearchParams;
    cookies: Map<string, string>;
    origin: string | null;
    body: Record<string, unknown>;
}

function fakeNeon() {
    const users = new Map<
        string,
        { id: string; email: string; name: string; password: string; verified: boolean }
    >();
    const sessions = new Map<string, string>();
    const requests: NeonRequest[] = [];
    let opened = 0;
    let outage: "down" | "unreachable" | null = null;
    let freshSessions = true;

    const userOut = (id: string) => {
        const u = [...users.values()].find((x) => x.id === id);
        if (!u) return null;
        const at = "2026-11-20T10:00:00.000Z";
        return {
            id: u.id,
            email: u.email,
            name: u.name,
            emailVerified: u.verified,
            image: null,
            createdAt: at,
            updatedAt: at,
        };
    };
    const sessionOut = (token: string, userId: string) => ({
        session: {
            id: `s_${token}`,
            token,
            userId,
            expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
            createdAt: "2026-11-20T10:00:00.000Z",
            updatedAt: "2026-11-20T10:00:00.000Z",
        },
        user: userOut(userId),
    });
    const json = (status: number, body: unknown, cookies: string[] = []) => {
        const headers = new Headers({ "content-type": "application/json" });
        for (const cookie of cookies) headers.append("set-cookie", cookie);
        return new Response(JSON.stringify(body), { status, headers });
    };
    // A token with characters that only survive the round trip if they're encoded.
    const open = (userId: string) => {
        opened += 1;
        const token = `tok${String(opened)}.sig+/=`;
        sessions.set(token, userId);
        const cookie = `${SESSION_NAME}=${encodeURIComponent(token)}; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax`;
        return { token, cookie };
    };

    const handle = (req: NeonRequest): Response => {
        const b = req.body;
        const email = typeof b["email"] === "string" ? b["email"].toLowerCase() : "";
        const user = users.get(email);
        const current = sessions.get(req.cookies.get(SESSION_NAME) ?? "");
        switch (req.path) {
            case "sign-up/email": {
                if (user) return json(422, { code: "USER_ALREADY_EXISTS", message: "exists" });
                const id = `neon_${String(users.size + 1)}`;
                const name = typeof b["name"] === "string" ? b["name"] : "";
                const password = typeof b["password"] === "string" ? b["password"] : "";
                users.set(email, { id, email, name, password, verified: false });
                return json(200, { token: null, user: userOut(id) });
            }
            case "sign-in/email": {
                if (!user || user.password !== b["password"])
                    return json(401, { code: "INVALID_EMAIL_OR_PASSWORD", message: "no" });
                if (!user.verified)
                    return json(403, { code: "EMAIL_NOT_VERIFIED", message: "verify" });
                const { token, cookie } = open(user.id);
                return json(200, { redirect: false, token, user: userOut(user.id) }, [cookie]);
            }
            case "email-otp/send-verification-otp":
                return json(200, { success: true });
            case "email-otp/verify-email": {
                if (!user || b["otp"] !== CODE)
                    return json(400, { code: "INVALID_OTP", message: "Invalid OTP" });
                user.verified = true;
                const { token, cookie } = open(user.id);
                return json(200, { status: true, token, user: userOut(user.id) }, [cookie]);
            }
            case "email-otp/reset-password": {
                if (!user || b["otp"] !== CODE)
                    return json(400, { code: "INVALID_OTP", message: "Invalid OTP" });
                user.password = typeof b["password"] === "string" ? b["password"] : "";
                return json(200, { success: true });
            }
            case "get-session": {
                const verifier = req.query.get("neon_auth_session_verifier");
                if (verifier) {
                    if (verifier !== "v1" || req.cookies.get(CHALLENGE_NAME) !== "ch1")
                        return json(401, { code: "INVALID_TOKEN", message: "no" });
                    users.set("g@example.test", {
                        id: "neon_g",
                        email: "g@example.test",
                        name: "Grace",
                        password: "",
                        verified: true,
                    });
                    const { token, cookie } = open("neon_g");
                    return json(200, sessionOut(token, "neon_g"), [cookie]);
                }
                const token = req.cookies.get(SESSION_NAME) ?? "";
                return json(200, current ? sessionOut(token, current) : null);
            }
            case "sign-out":
                sessions.delete(req.cookies.get(SESSION_NAME) ?? "");
                return json(200, { success: true });
            case "update-user": {
                const u = [...users.values()].find((x) => x.id === current);
                if (!u) return json(401, { code: "UNAUTHORIZED", message: "no" });
                u.name = typeof b["name"] === "string" ? b["name"] : u.name;
                return json(200, { status: true });
            }
            case "delete-user": {
                const u = [...users.values()].find((x) => x.id === current);
                if (!u) return json(401, { code: "UNAUTHORIZED", message: "no" });
                if (!freshSessions)
                    return json(400, { code: "SESSION_EXPIRED", message: "sign in again" });
                users.delete(u.email);
                return json(200, { success: true, message: "User deleted" });
            }
            case "sign-in/social":
                return json(200, { url: "https://accounts.google.test/o/oauth2", redirect: true }, [
                    `${CHALLENGE_NAME}=ch1; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=Lax`,
                ]);
            default:
                return json(404, { message: "Not found" });
        }
    };

    const fetchFake = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
        if (outage === "unreachable") {
            const err = new TypeError("fetch failed");
            Object.assign(err, {
                cause: Object.assign(new Error("refused"), { code: "ECONNREFUSED" }),
            });
            return Promise.reject(err);
        }
        const url = new URL(input instanceof Request ? input.url : input.toString());
        const headers = new Headers(init?.headers);
        const cookies = new Map<string, string>();
        for (const part of (headers.get("cookie") ?? "").split(/;\s*/)) {
            const at = part.indexOf("=");
            if (at > 0) cookies.set(part.slice(0, at), decodeURIComponent(part.slice(at + 1)));
        }
        const raw = typeof init?.body === "string" ? init.body : "";
        const parsed: unknown = raw ? JSON.parse(raw) : {};
        const req: NeonRequest = {
            path: url.pathname.slice(new URL(NEON).pathname.length + 1),
            method: init?.method ?? "GET",
            query: url.searchParams,
            cookies,
            origin: headers.get("origin"),
            body: typeof parsed === "object" && parsed !== null ? { ...parsed } : {},
        };
        requests.push(req);
        if (outage === "down") return Promise.resolve(json(503, { message: "down" }));
        return Promise.resolve(handle(req));
    };

    return {
        fetch: fetchFake,
        requests,
        users,
        sessions,
        /** Requests to one path, leaving out the session lookups the SDK makes for its cache. */
        calls: (path: string) => requests.filter((r) => r.path === path),
        setOutage: (next: typeof outage) => {
            outage = next;
        },
        /** Makes delete-user refuse every session, as Neon does once a session isn't fresh. */
        staleSessions: () => {
            freshSessions = false;
        },
    };
}

describe("Neon Auth through the SDK", () => {
    let neon: ReturnType<typeof fakeNeon>;
    let logged: LogEntry[];
    let auth: NeonAuth;
    let forgetting: "allowed" | "refused";

    beforeEach(() => {
        neon = fakeNeon();
        vi.stubGlobal("fetch", neon.fetch);
        logged = [];
        forgetting = "allowed";
        auth = new NeonAuth({
            baseUrl: NEON,
            cookieSecret: "s".repeat(32),
            origin: APP,
            secure: true,
            names: (id) => Promise.resolve(id === "neon_1" ? "Ada" : null),
            forget: (id) => {
                if (forgetting === "refused")
                    return Promise.reject(new Error("permission denied for schema neon_auth"));
                const u = [...neon.users.values()].find((x) => x.id === id);
                if (u) neon.users.delete(u.email);
                return Promise.resolve();
            },
            log: (entry) => logged.push(entry),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    const signUp = () =>
        auth.signUp({ email: "Ada@example.test", password: "correct horse 9", name: "Ada" });

    it("signs up, and opens a session once the emailed code matches", async () => {
        expect(await signUp()).toBe("code");
        expect(neon.calls("sign-up/email")[0]?.origin).toBe(APP);
        expect(await auth.verify("ada@example.test", "999999")).toBeNull();
        const signed = await auth.verify("ada@example.test", CODE);
        expect(signed).toEqual({
            token: "tok1.sig+/=",
            identity: { id: "neon_1", email: "ada@example.test", name: "Ada" },
        });
    });

    it("sends a new code to an address that signed up without verifying", async () => {
        await signUp();
        expect(await signUp()).toBe("code");
        expect(neon.calls("email-otp/send-verification-otp")[0]?.body).toEqual({
            email: "Ada@example.test",
            type: "email-verification",
        });
    });

    it("sends a verified address to sign in, closing the session the check opened", async () => {
        await signUp();
        await auth.verify("ada@example.test", CODE);
        expect(await signUp()).toBe("sign-in");
        expect(neon.calls("sign-out")).toHaveLength(1);
        expect(neon.sessions.size).toBe(1);
        const other = await auth.signUp({
            email: "ada@example.test",
            password: "someone else",
            name: "Not Ada",
        });
        expect(other).toBe("sign-in");
    });

    it("signs in, and answers a wrong password or an unverified address with null", async () => {
        await signUp();
        expect(await auth.signIn("ada@example.test", "correct horse 9")).toBeNull();
        await auth.verify("ada@example.test", CODE);
        expect(await auth.signIn("ada@example.test", "wrong")).toBeNull();
        const signed = await auth.signIn("ada@example.test", "correct horse 9");
        expect(signed?.identity.id).toBe("neon_1");
    });

    it("reads a session from Neon's cookie, and caches the answer", async () => {
        await signUp();
        const signed = await auth.verify("ada@example.test", CODE);
        const token = signed?.token ?? "";
        const before = neon.calls("get-session").length;
        expect(await auth.session(token)).toEqual(signed?.identity);
        expect(await auth.session(token)).toEqual(signed?.identity);
        const lookups = neon.calls("get-session").slice(before);
        expect(lookups).toHaveLength(1);
        expect(lookups[0]?.cookies.get(SESSION_NAME)).toBe(token);
        expect(await auth.session("not-a-session")).toBeNull();
    });

    it("tells an outage apart from a signed-out visit", async () => {
        neon.setOutage("down");
        await expect(auth.session("tok")).rejects.toThrow(AuthUnavailable);
        await expect(auth.signIn("a@example.test", "pw")).rejects.toThrow(AuthUnavailable);
        neon.setOutage("unreachable");
        await expect(auth.session("tok")).rejects.toThrow(AuthUnavailable);
        await expect(signUp()).rejects.toThrow(AuthUnavailable);
    });

    it("resets a password with the emailed code and signs in with the new one", async () => {
        await signUp();
        await auth.verify("ada@example.test", CODE);
        await auth.requestReset("ada@example.test");
        expect(neon.calls("email-otp/send-verification-otp").at(-1)?.body).toEqual({
            email: "ada@example.test",
            type: "forget-password",
        });
        expect(await auth.confirmReset("ada@example.test", "000000", "new password 1")).toBeNull();
        const signed = await auth.confirmReset("ada@example.test", CODE, "new password 1");
        expect(signed?.identity.email).toBe("ada@example.test");
        expect(await auth.signIn("ada@example.test", "correct horse 9")).toBeNull();
    });

    it("renames, signs out, deletes, and looks up a public name", async () => {
        await signUp();
        const signed = await auth.verify("ada@example.test", CODE);
        if (!signed) throw new Error("expected a session");
        await auth.rename({ token: signed.token, identity: signed.identity }, "Ada L");
        expect(neon.users.get("ada@example.test")?.name).toBe("Ada L");
        expect((await auth.session(signed.token))?.name).toBe("Ada L");
        expect(await auth.publicName("neon_1")).toBe("Ada");

        expect(await auth.remove({ token: signed.token, identity: signed.identity })).toBe(true);
        expect(neon.users.size).toBe(0);

        const again = await auth.signIn("ada@example.test", "correct horse 9");
        expect(again).toBeNull();
        await auth.signOut("tok-gone");
        expect(neon.calls("sign-out").at(-1)?.cookies.get(SESSION_NAME)).toBe("tok-gone");
    });

    it("ends the session and deletes from neon_auth when Neon refuses delete-user", async () => {
        await signUp();
        const signed = await auth.verify("ada@example.test", CODE);
        if (!signed) throw new Error("expected a session");
        neon.staleSessions();
        expect(await auth.remove({ token: signed.token, identity: signed.identity })).toBe(true);
        expect(neon.calls("sign-out").at(-1)?.cookies.get(SESSION_NAME)).toBe(signed.token);
        expect(neon.sessions.size).toBe(0);
        expect(neon.users.size).toBe(0);
        expect(logged.at(-1)).toMatchObject({ level: "warn", userId: "neon_1" });
    });

    it("says the sign-in is still there when neon_auth can't be written either", async () => {
        await signUp();
        const signed = await auth.verify("ada@example.test", CODE);
        if (!signed) throw new Error("expected a session");
        neon.staleSessions();
        forgetting = "refused";
        expect(await auth.remove({ token: signed.token, identity: signed.identity })).toBe(false);
        expect(neon.sessions.size).toBe(0);
        expect(neon.users.size).toBe(1);
        expect(logged.at(-1)).toMatchObject({ level: "error", userId: "neon_1" });
    });

    it("refuses to rename when Neon says no", async () => {
        const nobody = { token: "x", identity: { id: "n", email: "n@example.test", name: "N" } };
        await expect(auth.rename(nobody, "New")).rejects.toThrow(AuthUnavailable);
    });

    it("signs in with Google through Neon's challenge and verifier", async () => {
        const app = new Hono();
        const back = `${APP}/api/v1/auth/google/callback`;
        app.get("/api/v1/auth/google", (c) => auth.googleStart(c, back, "/billing", "st"));
        app.get("/api/v1/auth/google/callback", async (c) => c.json(await auth.googleFinish(c)));

        const start = await app.request("/api/v1/auth/google");
        expect(start.status).toBe(302);
        expect(start.headers.get("location")).toBe("https://accounts.google.test/o/oauth2");
        const social = neon.calls("sign-in/social")[0];
        expect(social?.body).toEqual({
            provider: "google",
            callbackURL: `${back}?return=%2Fbilling&state=st`,
            errorCallbackURL: `${back}?return=%2Fbilling&state=st`,
        });
        const cookie = /cellwise_google_challenge=([^;]+);.*Path=\/api\/v1\/auth\/google/.exec(
            start.headers.get("set-cookie") ?? "",
        );
        expect(cookie?.[1]).toBe("ch1");

        const cancelled = await app.request("/api/v1/auth/google/callback?error=access_denied", {
            headers: { Cookie: "cellwise_google_challenge=ch1" },
        });
        expect(await cancelled.json()).toBeNull();

        const forged = await app.request(
            "/api/v1/auth/google/callback?neon_auth_session_verifier=v1",
        );
        expect(await forged.json()).toBeNull();

        const done = await app.request(
            "/api/v1/auth/google/callback?neon_auth_session_verifier=v1&state=st",
            { headers: { Cookie: "cellwise_google_challenge=ch1" } },
        );
        expect(await done.json()).toMatchObject({
            identity: { id: "neon_g", email: "g@example.test", name: "Grace" },
        });
        expect(done.headers.get("set-cookie")).toMatch(/cellwise_google_challenge=;/);
    });
});

describe("auth from the config", () => {
    const neonEnv = {
        NEON_AUTH_BASE_URL: `${NEON}/`,
        NEON_AUTH_COOKIE_SECRET: "s".repeat(32),
    };

    it("uses Neon Auth when it's configured and the stand-in under stand-ins", () => {
        const neonAuth = authFromConfig(loadConfig(neonEnv), null, silent);
        expect(neonAuth).toBeInstanceOf(NeonAuth);
        const standIn = authFromConfig(
            loadConfig({ ...neonEnv, CELLWISE_STAND_INS: "1" }),
            null,
            silent,
        );
        expect(standIn).toBeInstanceOf(StandInAuth);
    });

    it("runs without auth outside production, and says sign-in isn't set up", async () => {
        expect(authFromConfig(loadConfig({}), null, silent)).toBeNull();
        const app = createApp({ config: loadConfig({ WEB_URL: WEB }), auth: null, log: silent });
        const res = await app.request("/api/v1/auth/sign-in", {
            method: "POST",
            headers: { "Content-Type": "application/json", Origin: WEB },
            body: JSON.stringify({ email: "a@example.test", password: "pw" }),
        });
        expect(res.status).toBe(501);
        expect(await res.json()).toEqual({ error: "not_implemented" });
        const google = await app.request("/api/v1/auth/google?return=/billing");
        expect(google.headers.get("location")).toBe(`${WEB}/sign-in?google=not-set-up`);
    });
});

describe("the stand-in's users file", () => {
    let dir = "";
    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), "cellwise-stand-in-"));
    });
    afterEach(() => {
        rmSync(dir, { recursive: true, force: true });
    });

    it("keeps users, names and passwords across a restart when given a file", async () => {
        const file = join(dir, "nested", "users.json");
        const first = new StandInAuth({ file });
        const next = await first.signUp({
            email: "Ada@Example.test",
            password: "pw-12345",
            name: "Ada",
        });
        expect(next).toBe("code");
        const signed = await first.verify("ada@example.test", "000000");
        if (!signed) throw new Error("No session");
        await first.rename(signed, "Ada Lovelace");

        const second = new StandInAuth({ file });
        const again = await second.signIn("ada@example.test", "pw-12345");
        expect(again?.identity).toEqual({
            id: signed.identity.id,
            email: "ada@example.test",
            name: "Ada Lovelace",
        });
        expect(await second.signIn("ada@example.test", "wrong-password")).toBeNull();
        // Sessions stay in memory, so a restart signs people out.
        expect(await second.session(signed.token)).toBeNull();

        second.forget(signed.identity.id);
        expect(new StandInAuth({ file }).knownIds()).toEqual([]);
    });

    it("keeps users in memory only without a file, as tests and CI run", async () => {
        expect(loadConfig({ CELLWISE_STAND_INS: "1" }).standInAuthFile).toBeNull();
        const auth = new StandInAuth();
        await auth.signUp({ email: "b@example.test", password: "pw-12345", name: "B" });
        await auth.verify("b@example.test", "000000");
        expect(auth.knownIds()).toHaveLength(1);
        expect(new StandInAuth().knownIds()).toEqual([]);
        expect(readdirSync(dir)).toEqual([]);
    });

    it("reads the file path from CELLWISE_STAND_IN_AUTH_FILE", () => {
        const file = join(dir, "users.json");
        const config = loadConfig({ CELLWISE_STAND_INS: "1", CELLWISE_STAND_IN_AUTH_FILE: file });
        expect(config.standInAuthFile).toBe(file);
        expect(loadConfig({ CELLWISE_STAND_IN_AUTH_FILE: "" }).standInAuthFile).toBeNull();
    });
});
