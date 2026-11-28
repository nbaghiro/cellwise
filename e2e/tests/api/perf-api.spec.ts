import { API_ROUTES, expect, surface, test } from "../../src/support";
import type { APIRequestContext } from "@playwright/test";
import { complete, IDS, signInAs, testEmail } from "./api-stand-ins";

// Ids from .docs/e2e-surfaces.md, PERF-API. The budget holds locally against the test database;
// it says nothing about a deployed API.

const p95 = (samples: number[]) => {
    const sorted = [...samples].sort((a, b) => a - b);
    return sorted[Math.ceil(sorted.length * 0.95) - 1] ?? Infinity;
};

async function time(request: APIRequestContext, path: string, count: number) {
    const samples: number[] = [];
    for (let i = 0; i < count; i++) {
        const start = performance.now();
        const res = await request.get(path);
        await res.body();
        samples.push(performance.now() - start);
        expect(res.status(), path).toBe(200);
    }
    return samples;
}

surface("PERF-API", () => {
    test("PERF-API-01 catalogue and progress answer within 150 ms at p95", async ({ request }) => {
        await signInAs(request, testEmail(test.info()));
        expect((await complete(request, IDS.firstOfUnit)).status()).toBe(201);
        // One warm-up each, so connection setup isn't counted.
        await time(request, API_ROUTES.catalog, 1);
        await time(request, API_ROUTES.progress, 1);

        const catalogue = await time(request, API_ROUTES.catalog, 50);
        const progress = await time(request, API_ROUTES.progress, 50);
        expect(p95(catalogue), "catalogue p95 in ms").toBeLessThan(150);
        expect(p95(progress), "progress p95 in ms").toBeLessThan(150);
    });
});
