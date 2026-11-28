import { gzipSync } from "node:zlib";
import { SITE_ROUTES, expect, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, PERF-BUNDLE, for the site. Runs in site-build against the built
// site; the app's entry budget is in tests/web-build. Sizes are read from what the server sends.

const KB = 1024;
const FAMILIES = ["Manrope", "Roboto Mono"];

surface("PERF-BUNDLE", () => {
    test("PERF-BUNDLE-02 the home page's JavaScript is under 60 KB gzipped", async ({
        request,
        baseURL,
    }) => {
        const html = await (await request.get(SITE_ROUTES.home)).text();
        const sources = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1] ?? "");
        const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
            .map((m) => m[1] ?? "")
            .join("\n");
        let total = gzipSync(Buffer.from(inline), { level: 9 }).length;
        for (const src of sources) {
            const res = await request.get(new URL(src, baseURL).href);
            expect(res.status(), src).toBe(200);
            total += gzipSync(await res.body(), { level: 9 }).length;
        }
        expect(total / KB, "home JavaScript in KB, gzipped").toBeLessThan(60);
    });

    test("PERF-BUNDLE-03 only the font weights in use load, as preloaded woff2", async ({
        page,
    }) => {
        const fonts: string[] = [];
        page.on("response", (res) => {
            if (res.request().resourceType() === "font") fonts.push(new URL(res.url()).pathname);
        });
        await page.goto(SITE_ROUTES.home);
        await page.evaluate(async () => {
            await document.fonts.ready;
        });

        expect(fonts.length, "the page loads its fonts").toBeGreaterThan(0);
        for (const font of fonts) expect(font, "every font file is woff2").toMatch(/\.woff2$/);

        const preloaded = await page
            .locator('link[rel="preload"][as="font"]')
            .evaluateAll((links) =>
                links.map((link) => ({
                    href: new URL((link as HTMLLinkElement).href).pathname,
                    type: link.getAttribute("type"),
                })),
            );
        for (const link of preloaded) expect(link.type).toBe("font/woff2");
        for (const font of fonts) {
            expect(
                preloaded.map((l) => l.href),
                `${font} is preloaded`,
            ).toContain(font);
        }

        const { loaded, used } = await page.evaluate(() => {
            const loadedFaces = [...document.fonts]
                .filter((face) => face.status === "loaded")
                .map((face) => `${face.family.replace(/["']/g, "")} ${face.weight}`);
            const usedFaces = new Set<string>();
            for (const element of document.querySelectorAll("body *")) {
                if (!element.textContent.trim()) continue;
                const style = getComputedStyle(element);
                const family = (style.fontFamily.split(",")[0] ?? "").replace(/["']/g, "").trim();
                usedFaces.add(`${family} ${style.fontWeight}`);
            }
            return { loaded: loadedFaces, used: [...usedFaces] };
        });
        for (const face of loaded) {
            expect(
                FAMILIES.some((family) => face.startsWith(family)),
                face,
            ).toBe(true);
            expect(used, `${face} is used on the page`).toContain(face);
        }
    });
});
