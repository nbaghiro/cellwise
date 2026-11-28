import type { APIRequestContext } from "@playwright/test";
import { APP_ROUTES, expect, LOCK, loadCatalog, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, BILL-GATE-11. Runs in web-build against the production build:
// every script the app can load, entry and lazy chunks, is read and searched for Pro exercises.

/** Every JS file the app can load: the entry's scripts and each chunk they name, recursively. */
async function allScripts(request: APIRequestContext, base: string): Promise<Map<string, string>> {
    const html = await (await request.get(APP_ROUTES.library)).text();
    const queue = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((m) => m[1] ?? "");
    const seen = new Map<string, string>();
    while (queue.length) {
        const url = new URL(queue.shift() ?? "", base).href;
        if (seen.has(url)) continue;
        const res = await request.get(url);
        expect(res.status(), url).toBe(200);
        const code = await res.text();
        seen.set(url, code);
        for (const m of code.matchAll(/["'`(/]((?:\/?assets\/)?[\w.-]+\.js)["'`)]/g)) {
            const path = m[1] ?? "";
            queue.push(
                path.includes("assets/") ? `/${path.replace(/^\//, "")}` : `/assets/${path}`,
            );
        }
    }
    return seen;
}

surface("BILL-GATE", () => {
    test("BILL-GATE-11 the built app carries no Pro exercise's steps or solutions", async ({
        request,
        baseURL,
    }) => {
        const scripts = await allScripts(request, baseURL ?? "");
        expect(scripts.size).toBeGreaterThan(3);
        const code = [...scripts.values()].join("\n");
        // Lock it with $ is the guided format's own sample in the design reference, so it ships
        // with the format; every other Pro exercise must not.
        const pro = loadCatalog()
            .units.flatMap((u) => u.exercises)
            .filter((e) => e.access === "pro" && e.id !== LOCK.id);
        expect(pro.length).toBeGreaterThan(0);
        for (const exercise of pro) {
            const strings = exercise.steps.flatMap((step) => [
                step.title,
                ...step.solution.flatMap((a) => (a.do === "enter" ? [a.text] : [])),
            ]);
            for (const text of strings.filter((t) => t.length >= 14))
                expect(code.includes(text), `${exercise.id}: "${text}"`).toBe(false);
        }
    });
});
