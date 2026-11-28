import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAccountSync } from "./account-sync";
import { clearDelivered, readBrowserProgress, readOutbox } from "./outbox";

class Memory {
    readonly map = new Map<string, string>();
    getItem(key: string) {
        return this.map.get(key) ?? null;
    }
    setItem(key: string, value: string) {
        this.map.set(key, value);
    }
}

const AT = "2026-11-20T10:00:00.000Z";

function hooks() {
    return { account: "u1", expired: vi.fn(), waiting: vi.fn(), updated: vi.fn() };
}

const answer = (status: number, body: unknown = null) =>
    Promise.resolve(new Response(body === null ? "" : JSON.stringify(body), { status }));

describe("the account sync", () => {
    beforeEach(() => {
        vi.stubGlobal("localStorage", new Memory());
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("says saving while a finish is on its way, then saved", async () => {
        let release: (r: Response) => void = () => undefined;
        vi.stubGlobal(
            "fetch",
            vi.fn(() => new Promise<Response>((resolve) => (release = resolve))),
        );
        const sync = createAccountSync(hooks());
        const done = sync.finish("formulas/a", AT);
        expect(sync.status()).toBe("saving");
        release(new Response("{}", { status: 201 }));
        await done;
        expect(sync.status()).toBe("saved");
        expect(readOutbox("u1")).toEqual({ started: {}, done: {} });
    });

    it("keeps a finish in this browser when the API can't be reached", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(() => Promise.reject(new TypeError("offline"))),
        );
        const h = hooks();
        const sync = createAccountSync(h);
        await sync.finish("formulas/a", AT);
        expect(sync.status()).toBe("pending");
        expect(readOutbox("u1").done).toEqual({ "formulas/a": { finishedAt: AT } });
        expect(h.waiting).toHaveBeenCalledOnce();
        expect(h.expired).not.toHaveBeenCalled();
    });

    it("keeps an open and reports an ended session on 401", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(() => answer(401, { error: "unauthorized" })),
        );
        const h = hooks();
        const sync = createAccountSync(h);
        await sync.open("formulas/b", AT);
        expect(readOutbox("u1").started).toEqual({ "formulas/b": AT });
        expect(h.expired).toHaveBeenCalledOnce();
    });

    it("sends a failed settings change again with the next one", async () => {
        const bodies: unknown[] = [];
        const fetch = vi.fn((_: string, init: RequestInit) => {
            bodies.push(JSON.parse(typeof init.body === "string" ? init.body : "null"));
            return bodies.length === 1
                ? Promise.reject(new TypeError("offline"))
                : answer(200, {
                      id: "u1",
                      email: "a@example.test",
                      name: "Grace",
                      handle: null,
                      keyboard: "mac",
                      plan: "free",
                      trialEndsAt: null,
                      proUntil: null,
                      createdAt: AT,
                  });
        });
        vi.stubGlobal("fetch", fetch);
        const h = hooks();
        const sync = createAccountSync(h);
        await sync.saveSettings({ keyboard: "mac" });
        await sync.saveSettings({ name: "Grace" });
        expect(bodies).toEqual([{ keyboard: "mac" }, { keyboard: "mac", name: "Grace" }]);
        expect(h.updated).toHaveBeenCalledOnce();
    });

    it("shows only the newest settings save when answers come back out of order", async () => {
        const user = (name: string) => ({
            id: "u1",
            email: "a@example.test",
            name,
            handle: null,
            keyboard: "mac",
            plan: "free",
            trialEndsAt: null,
            proUntil: null,
            createdAt: AT,
        });
        const releases: (() => void)[] = [];
        const fetch = vi.fn((_: string, init: RequestInit) => {
            const body = JSON.parse(typeof init.body === "string" ? init.body : "{}") as {
                name?: string;
            };
            return new Promise<Response>((resolve) => {
                releases.push(() => {
                    resolve(
                        new Response(JSON.stringify(user(body.name ?? "Ada")), { status: 200 }),
                    );
                });
            });
        });
        vi.stubGlobal("fetch", fetch);
        const h = hooks();
        const sync = createAccountSync(h);
        const first = sync.saveSettings({ keyboard: "mac" });
        const second = sync.saveSettings({ name: "Grace" });
        releases[1]?.();
        await second;
        releases[0]?.();
        await first;
        expect(h.updated).toHaveBeenCalledOnce();
        expect(h.updated).toHaveBeenCalledWith(expect.objectContaining({ name: "Grace" }));
        expect(sync.status()).toBe("saved");
    });
});

describe("the outbox", () => {
    beforeEach(() => {
        vi.stubGlobal("localStorage", new Memory());
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("takes out what a merge delivered and keeps what came after", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(() => Promise.reject(new TypeError("offline"))),
        );
        const sync = createAccountSync(hooks());
        await sync.finish("formulas/a", AT);
        const sent = readOutbox("u1");
        await sync.finish("formulas/b", AT);
        clearDelivered("u1", sent);
        expect(readOutbox("u1").done).toEqual({ "formulas/b": { finishedAt: AT } });
    });

    it("keeps an account's writes apart from signed-out progress and from other accounts", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(() => Promise.reject(new TypeError("offline"))),
        );
        await createAccountSync(hooks()).finish("formulas/a", AT);
        expect(readBrowserProgress()).toEqual({ started: {}, done: {} });
        expect(readOutbox("u2")).toEqual({ started: {}, done: {} });
        await createAccountSync({ ...hooks(), account: "u2" }).finish("formulas/b", AT);
        expect(readOutbox("u1")).toEqual({ started: {}, done: {} });
        expect(readOutbox("u2").done).toEqual({ "formulas/b": { finishedAt: AT } });
    });
});
