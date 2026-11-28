import {
    API_ROUTES,
    AUTH_ROUTES,
    catalog,
    complete,
    expect,
    foreignEvent,
    IDS,
    postWebhook,
    signInAs,
    surface,
    test,
    testEmail,
} from "../../src/support";
import type { APIResponse } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, API-RATELIMIT. Each burst comes from its own documentation
// address (RFC 5737), so it can't limit the other journeys running beside it. The addresses start
// from a random offset that changes on every run and every retry (a retry gets a fresh worker), so
// a run inside the limiter's window of an earlier one doesn't start already limited.

const NETS = ["192.0.2", "198.51.100", "203.0.113"];
const SPACE = NETS.length * 254;
const offset = Math.floor(Math.random() * SPACE);

const from = (n: number) => {
    const k = (offset + n) % SPACE;
    return { "X-Forwarded-For": `${NETS[Math.floor(k / 254)] ?? ""}.${String((k % 254) + 1)}` };
};

/** Sends up to `max` requests one after another and returns them, stopping at the first 429. */
async function burst(max: number, send: (i: number) => Promise<APIResponse>) {
    const answers: APIResponse[] = [];
    for (let i = 0; i < max; i++) {
        const res = await send(i);
        answers.push(res);
        if (res.status() === 429) break;
    }
    return answers;
}

surface("API-RATELIMIT", () => {
    test("API-RATELIMIT-01 a burst of sign-ins from one address answers 429", async ({
        request,
    }) => {
        const email = testEmail(test.info());
        const answers = await burst(100, () =>
            request.post(AUTH_ROUTES.signIn, {
                data: { email, password: "not the password" },
                headers: from(11),
            }),
        );
        const last = answers.at(-1);
        expect(answers[0]?.status()).toBe(401);
        expect(last?.status(), "the burst is limited within 100 attempts").toBe(429);
        expect(Number(last?.headers()["retry-after"])).toBeGreaterThan(0);
        // Another address is still let through.
        const other = await request.post(AUTH_ROUTES.signIn, {
            data: { email, password: "not the password" },
            headers: from(12),
        });
        expect(other.status()).toBe(401);
    });

    test("API-RATELIMIT-02 a burst of completions from one account answers 429", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()));
        const { version } = await catalog(request);
        const answers = await burst(300, () =>
            complete(request, IDS.firstOfUnit, { contentVersion: version, headers: from(21) }),
        );
        expect(answers[0]?.status()).toBe(201);
        expect(answers.at(-1)?.status(), "the burst is limited within 300 completions").toBe(429);
    });

    test("API-RATELIMIT-03 health and the catalogue aren't limited at normal rates", async ({
        request,
    }) => {
        for (let i = 0; i < 30; i++) {
            const health = await request.get(API_ROUTES.health, { headers: from(31) });
            expect(health.status(), `health ${String(i)}`).toBe(200);
            const cat = await request.get(API_ROUTES.catalog, { headers: from(31) });
            expect(cat.status(), `catalogue ${String(i)}`).toBe(200);
        }
    });

    test("API-RATELIMIT-04 the webhook is never limited", async ({ request }) => {
        const project = test.info().project.name;
        for (let i = 0; i < 150; i++) {
            const event = foreignEvent(`evt_ratelimit_${project}_${String(i)}`);
            const res = await postWebhook(request, event, { headers: from(41) });
            expect(res.status(), `webhook ${String(i)}`).toBe(200);
        }
    });
});
