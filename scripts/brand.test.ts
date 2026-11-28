// The brand's CSS and TypeScript tokens are written by hand in two places, so they're compared here.

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ICONS, icon, isIconName, mark, markFixed, tokens } from "@cellwise/brand";
import { describe, expect, it } from "vitest";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("brand tokens", () => {
    it("match between tokens.css and tokens.ts", () => {
        const css = readFileSync(join(REPO, "packages/brand/styles/tokens.css"), "utf8");
        const fromCss = Object.fromEntries(
            [...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(
                (m) => [m[1] ?? "", m[2]?.trim() ?? ""] as const,
            ),
        );
        expect(fromCss).toEqual(tokens);
    });

    it("keep the Treasury green", () => {
        expect(tokens.primary).toBe("#1f4d3a");
        expect(tokens.paper).toBe("#f5f7f1");
        expect(tokens.rule).toBe("#c7d0c3");
    });
});

describe("brand icons", () => {
    it("render a Lucide icon at the text size, hidden from screen readers by default", () => {
        const svg = icon("award");
        expect(svg).toMatch(/^<svg [^>]*width="1em"[^>]*aria-hidden="true"/);
        expect(svg).toContain("<circle");
    });

    it("label an icon that carries meaning", () => {
        expect(icon("check", { label: "Done" })).toContain('aria-label="Done"');
    });

    it("know which names exist", () => {
        expect(isIconName("sigma")).toBe(true);
        expect(isIconName("not-an-icon")).toBe(false);
        expect(Object.keys(ICONS).length).toBeGreaterThan(100);
    });
});

describe("brand mark", () => {
    it("draws four cells with the last one selected", () => {
        const svg = mark();
        expect(svg.match(/<rect /g)).toHaveLength(5);
        expect(svg).toContain('fill="var(--primary)"');
    });
});

describe("favicons", () => {
    it.each(["apps/web/public/favicon.svg", "apps/site/public/favicon.svg"])(
        "%s is the fixed-colour mark",
        (file) => {
            expect(readFileSync(join(REPO, file), "utf8").trim()).toBe(markFixed("32px"));
        },
    );
});
