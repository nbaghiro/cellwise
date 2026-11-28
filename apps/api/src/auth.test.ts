// Runs against a real Postgres when CELLWISE_TEST_DATABASE_URL is set, in a database of its own
// that it creates, migrates and drops.
import { randomBytes } from "node:crypto";
import { createDb, MIGRATIONS_FOLDER } from "@cellwise/db";
import type { DbHandle } from "@cellwise/db";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { AuthConfigError, authFromEnv, NeonAuth, StandInAuth } from "./auth";
import { loadConfig } from "./config";
import { silent } from "./log";

const serverUrl = process.env["CELLWISE_TEST_DATABASE_URL"];
const WEB = "http://localhost:8142";
const NOW = "2026-11-20T10:00:00.000Z";

describe.skipIf(!serverUrl)("accounts and progress in Postgres", () => {
    const base = new URL(serverUrl ?? "postgres://localhost/unused");
    const name = `cellwise_api_t${randomBytes(4).toString("hex")}`;
    const admin = postgres(base.toString(), { max: 1, onnotice: () => undefined });
    let handle: DbHandle | undefined;
    let app: ReturnType<typeof createApp>;

    beforeAll(async () => {
        await admin.unsafe(`create database "${name}"`);
        const url = new URL(base);
        url.pathname = `/${name}`;
        handle = createDb(url.toString(), { max: 4 });
        await migrate(handle.db, { migrationsFolder: MIGRATIONS_FOLDER });
        app = createApp({
            config: loadConfig({ WEB_URL: WEB, CELLWISE_STAND_INS: "1" }),
            db: handle,
            auth: new StandInAuth(),
            log: silent,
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

    it("merges browser progress once, keeping the earlier finish", async () => {
        const call = client();
        await call("POST", "/api/v1/auth/sign-in", {
            email: "ada@example.test",
            password: "correct horse 9",
        });
        const id = "formulas/order-of-operations";
        expect(
            (await call("POST", "/api/v1/progress/completions", { exerciseId: id })).status,
        ).toBe(201);
        const record = [{ exerciseId: id, openedAt: NOW, finishedAt: "2026-11-01T00:00:00.000Z" }];
        const first = await call("POST", "/api/v1/progress/merge", record);
        const second = await call("POST", "/api/v1/progress/merge", record);
        const merged: unknown = await first.json();
        expect(await second.json()).toEqual(merged);
        expect(merged).toEqual([
            { exerciseId: id, openedAt: NOW, finishedAt: "2026-11-01T00:00:00.000Z" },
        ]);
        const badges = await call("GET", "/api/v1/badges");
        expect(await badges.json()).toEqual({
            exercises: [{ id, earnedAt: "2026-11-01T00:00:00.000Z" }],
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

    it("merges only known ids, and no Pro finish on Free", async () => {
        const call = client();
        await call("POST", "/api/v1/test/session", { email: "m@example.test", plan: "free" });
        const old = "2020-01-01T00:00:00.000Z";
        const res = await call("POST", "/api/v1/progress/merge", [
            { exerciseId: "formulas/three-d-references", openedAt: old, finishedAt: old },
            { exerciseId: "formulas/no-such-exercise", openedAt: NOW, finishedAt: NOW },
        ]);
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual([
            { exerciseId: "formulas/three-d-references", openedAt: old, finishedAt: null },
        ]);
        const badges = await call("GET", "/api/v1/badges");
        expect(await badges.json()).toEqual({ exercises: [], units: [], courses: [] });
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
        expect(ok.headers.get("location")).toBe(`${WEB}/billing`);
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

describe("auth from the environment", () => {
    const production = loadConfig({
        NODE_ENV: "production",
        DATABASE_URL: "postgres://db.example/cellwise",
        WEB_URL: "https://app.example",
    });

    it("refuses to start production without Neon Auth", () => {
        expect(() => authFromEnv(production, {}, null)).toThrow(AuthConfigError);
        const auth = authFromEnv(production, { NEON_AUTH_URL: "https://auth.example/" }, null);
        expect(auth).toBeInstanceOf(NeonAuth);
    });

    it("runs without auth outside production", () => {
        expect(authFromEnv(loadConfig({}), {}, null)).toBeNull();
    });
});
