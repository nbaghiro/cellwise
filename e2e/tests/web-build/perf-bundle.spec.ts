import { gzipSync } from "node:zlib";
import type { APIRequestContext, Page } from "@playwright/test";
import { PLAYER, REFERENCE } from "../../src/contract/testids";
import { APP_ROUTES, expect, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, PERF-BUNDLE, for the web app. Runs in web-build against the
// production build; the site's budgets are in tests/site-build. Sizes are read from what the
// server sends, so the same check runs against staging.

const KB = 1024;
const exercise = "formulas/order-of-operations";

/** Script and modulepreload URLs the HTML entry loads before any screen asks for more. */
function entryScripts(html: string, base: string): string[] {
    const urls = new Set<string>();
    for (const match of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) urls.add(match[1] ?? "");
    for (const match of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) {
        urls.add(match[1] ?? "");
    }
    return [...urls].filter(Boolean).map((url) => new URL(url, base).href);
}

async function gzipped(request: APIRequestContext, url: string): Promise<number> {
    const res = await request.get(url);
    expect(res.status(), url).toBe(200);
    return gzipSync(await res.body(), { level: 9 }).length;
}

/** JavaScript the page fetches while opening a screen. */
async function scriptsWhile(page: Page, open: () => Promise<void>): Promise<string[]> {
    const urls: string[] = [];
    const listen = (res: { url: () => string; request: () => { resourceType: () => string } }) => {
        if (res.request().resourceType() === "script") urls.push(res.url());
    };
    page.on("response", listen);
    await open();
    page.off("response", listen);
    return urls;
}

surface("PERF-BUNDLE", () => {
    test("PERF-BUNDLE-01 the app's entry is under 200 KB gzipped, with formats split out", async ({
        page,
        request,
        baseURL,
    }) => {
        const base = baseURL ?? "";
        const html = await (await request.get(APP_ROUTES.library)).text();
        const entry = entryScripts(html, base);
        expect(entry.length, "the HTML loads at least one script").toBeGreaterThan(0);
        let total = 0;
        for (const url of entry) total += await gzipped(request, url);
        expect(total / KB, "entry JavaScript in KB, gzipped").toBeLessThan(200);

        const atStart = await scriptsWhile(page, async () => {
            await page.goto(APP_ROUTES.library);
            await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        });
        const forExercise = await scriptsWhile(page, async () => {
            await page.goto(APP_ROUTES.exercise(exercise));
            await expect(tid(page, PLAYER.stage)).toBeVisible();
        });
        const forReference = await scriptsWhile(page, async () => {
            await page.goto(APP_ROUTES.referenceFn("SUMIFS"));
            await expect(tid(page, REFERENCE.detail)).toBeVisible();
        });
        const isNew = (url: string) => !atStart.includes(url) && !entry.includes(url);
        expect(forExercise.filter(isNew), "the exercise formats load on demand").not.toEqual([]);
        expect(forReference.filter(isNew), "the reference loads on demand").not.toEqual([]);
    });
});
