import { ApiError, ExerciseProgress, Health } from "@cellwise/contract";
import { HTTPException } from "hono/http-exception";
import { describe, expect, it, vi } from "vitest";
import { type AppDeps, createApp } from "./app";
import { loadConfig } from "./config";
import { ApiFailure, readJson } from "./errors";
import { silent } from "./log";
import { standInSentry } from "./sentry";

const WEB = "http://localhost:8142";

function app(overrides: Partial<AppDeps> = {}) {
    return createApp({ config: loadConfig({ WEB_URL: WEB }), log: silent, ...overrides });
}

async function errorOf(res: Response) {
    return ApiError.parse(await res.json());
}

describe("GET /live", () => {
    it("answers without reading the database", async () => {
        const ping = vi.fn(() => Promise.reject(new Error("connection refused")));
        const res = await app({ db: { ping } }).request("/live");
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true });
        expect(ping).not.toHaveBeenCalled();
    });
});

describe("GET /health", () => {
    it("reports the database as skipped when there is none", async () => {
        const res = await app().request("/health");
        expect(res.status).toBe(200);
        expect(Health.parse(await res.json())).toEqual({ ok: true, db: "skipped" });
    });

    it("reports the database as up when it answers", async () => {
        const res = await app({ db: { ping: () => Promise.resolve() } }).request("/health");
        expect(res.status).toBe(200);
        expect(Health.parse(await res.json())).toEqual({ ok: true, db: "up" });
    });

    it("answers 503 when the database fails", async () => {
        const ping = () => Promise.reject(new Error("connection refused"));
        const res = await app({ db: { ping } }).request("/health");
        expect(res.status).toBe(503);
        expect(Health.parse(await res.json())).toEqual({ ok: false, db: "down" });
    });

    it("answers 503 when the database doesn't answer in time", async () => {
        const ping = () => new Promise<void>(() => undefined);
        const res = await app({ db: { ping }, healthTimeoutMs: 20 }).request("/health");
        expect(res.status).toBe(503);
        expect(Health.parse(await res.json())).toEqual({ ok: false, db: "down" });
    });
});

describe("the stand-in test routes", () => {
    const standIns = loadConfig({ WEB_URL: WEB, CELLWISE_STAND_INS: "1" });
    const db = {
        ping: () => Promise.resolve(),
        applied: () => Promise.resolve([{ tag: "0000_init", hash: "ab12" }]),
    };

    it("aren't served without stand-ins", async () => {
        const res = await app({ db }).request("/api/v1/test/db");
        expect(res.status).toBe(404);
        const faulted = await app({ db }).request("/health", {
            headers: { "X-Cellwise-Test-Fault": "db" },
        });
        expect(faulted.status).toBe(200);
    });

    it("report the applied migrations", async () => {
        const res = await app({ config: standIns, db }).request("/api/v1/test/db");
        expect(await res.json()).toEqual({
            connected: true,
            applied: [{ tag: "0000_init", hash: "ab12" }],
        });
    });

    it("let one request see the database as down", async () => {
        const res = await app({ config: standIns, db }).request("/health", {
            headers: { "X-Cellwise-Test-Fault": "db" },
        });
        expect(res.status).toBe(503);
        expect(Health.parse(await res.json())).toEqual({ ok: false, db: "down" });
        expect((await app({ config: standIns, db }).request("/health")).status).toBe(200);
    });
});

describe("the /api/v1 routers", () => {
    const paths = [
        ["POST", "/api/v1/billing/checkout"],
        ["POST", "/api/v1/billing/webhook"],
    ] as const;

    it.each(paths)("%s %s answers 501 not_implemented", async (method, path) => {
        const res = await app().request(path, { method });
        expect(res.status).toBe(501);
        expect(res.headers.get("content-type")).toMatch(/^application\/json/);
        expect(await errorOf(res)).toEqual({ error: "not_implemented" });
    });
});

describe("errors", () => {
    it.each(["/", "/nope", "/api/v1", "/api/v1/catalogue", "/v1/catalog"])(
        "answers an unknown path %s with a JSON 404",
        async (path) => {
            const res = await app().request(path);
            expect(res.status).toBe(404);
            expect(res.headers.get("content-type")).toMatch(/^application\/json/);
            expect(await errorOf(res)).toEqual({ error: "not_found" });
        },
    );

    it("answers an unhandled error with a bare 500, logs it and reports it", async () => {
        const report = vi.fn();
        const log = vi.fn();
        const a = app({ report, log });
        a.get("/boom", () => {
            throw new Error("secret detail");
        });
        const res = await a.request("/boom");
        expect(res.status).toBe(500);
        const id = res.headers.get("x-request-id");
        const text = await res.text();
        expect(JSON.parse(text)).toEqual({ error: "server" });
        expect(text).not.toContain("secret detail");
        expect(report).toHaveBeenCalledOnce();
        expect(report.mock.calls[0]?.[1]).toEqual({
            requestId: id,
            method: "GET",
            path: "/boom",
            route: "/boom",
            userId: null,
        });
        expect(log).toHaveBeenCalledWith(
            expect.objectContaining({ level: "error", requestId: id, msg: "secret detail" }),
        );
    });

    it("reports the route pattern, not the filled-in path", async () => {
        const report = vi.fn();
        const a = app({ report });
        a.get("/u/:handle", () => {
            throw new Error("boom");
        });
        await a.request("/u/ada");
        expect(report.mock.calls[0]?.[1]).toMatchObject({ path: "/u/ada", route: "/u/:handle" });
    });

    it("serves the Sentry stand-in's events with stand-ins on, filtered by request", async () => {
        const sentry = standInSentry({ env: "development", release: "3f2a9c1" });
        const a = app({
            config: loadConfig({ WEB_URL: WEB, CELLWISE_STAND_INS: "1" }),
            report: sentry.report,
            sentryEvents: sentry.events ?? null,
        });
        const res = await a.request("/api/v1/catalog", {
            headers: { "X-Cellwise-Test-Fault": "throw" },
        });
        expect(res.status).toBe(500);
        const id = res.headers.get("x-request-id") ?? "";
        const events = await a.request(`/api/v1/test/sentry?request=${id}`);
        expect(await events.json()).toEqual([
            {
                release: "3f2a9c1",
                environment: "development",
                exception: { type: "Error", value: "Test fault" },
                request: { id, method: "GET", route: "/api/v1/catalog" },
            },
        ]);
        const none = await a.request("/api/v1/test/sentry?request=other");
        expect(await none.json()).toEqual([]);
    });

    it("answers a thrown ApiFailure with its status and code, without reporting it", async () => {
        const report = vi.fn();
        const a = app({ report });
        a.get("/locked", () => {
            throw new ApiFailure(403, "plan_required");
        });
        const res = await a.request("/locked");
        expect(res.status).toBe(403);
        expect(await errorOf(res)).toEqual({ error: "plan_required" });
        expect(report).not.toHaveBeenCalled();
    });

    it("maps an HTTPException to the matching code", async () => {
        const a = app();
        a.get("/big", () => {
            throw new HTTPException(413);
        });
        const res = await a.request("/big");
        expect(res.status).toBe(413);
        expect(await errorOf(res)).toEqual({ error: "payload_too_large" });
    });

    describe("an invalid body", () => {
        const echo = () => {
            const a = app();
            a.post("/echo", async (c) => c.json(await readJson(c, ExerciseProgress), 201));
            return a;
        };
        const post = (body: string) =>
            echo().request("/echo", {
                method: "POST",
                body,
                headers: { "Content-Type": "application/json" },
            });

        it("answers 400 invalid with the zod issues", async () => {
            const res = await post(
                JSON.stringify({ exerciseId: "Not an id", openedAt: "yesterday" }),
            );
            expect(res.status).toBe(400);
            const body = await errorOf(res);
            expect(body.error).toBe("invalid");
            const paths = body.issues?.map((i) => i.path.join("."));
            expect(paths).toEqual(expect.arrayContaining(["exerciseId", "openedAt", "finishedAt"]));
        });

        it("answers 400 invalid when the body isn't JSON", async () => {
            const res = await post("{not json");
            expect(res.status).toBe(400);
            expect(await errorOf(res)).toEqual({
                error: "invalid",
                issues: [{ path: [], message: "Body is not valid JSON." }],
            });
        });

        it("passes a valid body through", async () => {
            const body = {
                exerciseId: "formulas/lock-it-with-dollar",
                openedAt: "2026-11-20T10:00:00.000Z",
                finishedAt: null,
            };
            const res = await post(JSON.stringify(body));
            expect(res.status).toBe(201);
            expect(await res.json()).toEqual(body);
        });
    });
});

describe("request ids", () => {
    it("gives every response an X-Request-Id", async () => {
        const res = await app().request("/health");
        expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    });

    it("ignores an incoming X-Request-Id", async () => {
        const res = await app().request("/nope", { headers: { "X-Request-Id": "abc-123" } });
        expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    });
});

describe("CORS", () => {
    it("allows the web app's origin with credentials", async () => {
        const res = await app().request("/health", { headers: { Origin: WEB } });
        expect(res.headers.get("access-control-allow-origin")).toBe(WEB);
        expect(res.headers.get("access-control-allow-credentials")).toBe("true");
    });

    it("answers a preflight from the web app's origin", async () => {
        const res = await app().request("/api/v1/progress/starts", {
            method: "OPTIONS",
            headers: {
                Origin: WEB,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        });
        expect(res.status).toBe(204);
        expect(res.headers.get("access-control-allow-origin")).toBe(WEB);
        expect(res.headers.get("access-control-allow-methods")).toContain("POST");
    });

    it("sends no CORS headers to another origin", async () => {
        const res = await app().request("/health", { headers: { Origin: "https://evil.test" } });
        expect(res.headers.get("access-control-allow-origin")).toBeNull();
        expect(res.headers.get("access-control-allow-credentials")).toBeNull();
    });

    it.each([{}, { Origin: "https://evil.test" }, { Origin: WEB }])(
        "varies on Origin once for %o",
        async (headers) => {
            const res = await app().request("/health", { headers });
            expect(res.headers.get("vary")).toBe("Origin");
        },
    );
});
