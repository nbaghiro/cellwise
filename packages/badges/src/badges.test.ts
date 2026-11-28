import { describe, expect, it } from "vitest";
import { badgeDate, badgeHtml, badgeLabel, badgeSvg, layout, tintHex } from "./index";
import type { BadgeArt } from "./index";

const count = (svg: string, tag: string) => {
    const outside = svg.replace(/<defs>.*?<\/defs>/g, "");
    return (outside.match(new RegExp(`<${tag}[ >]`, "g")) ?? []).length;
};

const ex = (size: number, earned = true): BadgeArt => ({
    kind: "exercise",
    icon: "lock",
    color: "#0b3d6e",
    earned,
    size,
    unitName: "Formulas",
    date: "20 Nov 2026",
});

describe("postmark badges", () => {
    it("draws waves, the unit and the date from 96px", () => {
        const { body } = layout(ex(140));
        expect(count(body, "path")).toBe(3);
        expect(body).toContain(">Formulas</textPath>");
        expect(body).toContain(">20 Nov 2026</textPath>");
    });

    it("keeps the waves and drops the words from 40px to 95px", () => {
        const { body } = layout(ex(52));
        expect(count(body, "path")).toBe(3);
        expect(body).not.toContain("textPath");
    });

    it("is the ring and icon only under 40px", () => {
        const { body } = layout(ex(24));
        expect(count(body, "path")).toBe(0);
        expect(count(body, "circle")).toBe(2);
    });

    it("draws a dashed grey circle before it's earned", () => {
        const { body, ink } = layout(ex(40, false));
        expect(count(body, "path")).toBe(0);
        expect(body).toContain('stroke-dasharray="3 3"');
        expect(ink).toBe("var(--ink3)");
    });

    it("frames a unit once and a course twice, inside a perforated edge", () => {
        const unit = layout({
            kind: "unit",
            icon: "sigma",
            color: "#0b3d6e",
            earned: true,
            size: 72,
        });
        expect(count(unit.body, "path")).toBe(1);
        expect(count(unit.body, "rect")).toBe(1);
        const course = layout({
            kind: "course",
            icon: "sprout",
            earned: true,
            size: 96,
            name: "Excel starter",
        });
        expect(count(course.body, "path")).toBe(1);
        expect(count(course.body, "rect")).toBe(2);
        expect(course.label).toBe("Excel starter");
    });

    it("lays out the reference's markup with the icon as its own svg", () => {
        const html = badgeHtml(ex(96), {
            label: "Lock it with $ badge, earned 20 Nov 2026",
            attrs: { "data-testid": "badge-art" },
        });
        expect(html.startsWith("<span ")).toBe(true);
        expect(html).toContain('role="img"');
        expect(html).toContain('aria-label="Lock it with $ badge, earned 20 Nov 2026"');
        expect(html).toContain('data-testid="badge-art"');
        expect((html.match(/data-icon="lock"/g) ?? []).length).toBe(1);
        expect(html.indexOf('viewBox="0 0 100 100"')).toBeLessThan(html.indexOf("data-icon"));
    });

    it("draws a self-contained svg in flat colours for emails", () => {
        const svg = badgeSvg(ex(140), "flat");
        expect(svg).not.toContain("var(--");
        expect(svg).not.toContain("color-mix");
        expect(svg).toContain(tintHex("#0b3d6e", 7));
    });

    it("falls back to the award icon for an unknown name", () => {
        expect(layout({ ...ex(40), icon: "not-an-icon" }).icon).toBe("award");
    });
});

describe("badge words", () => {
    it("dates in the reader's locale order", () => {
        expect(badgeDate("2026-11-03T10:00:00Z", "en-GB", "UTC")).toBe("3 Nov 2026");
    });

    it("names a badge earned or not yet", () => {
        expect(badgeLabel("Formulas", null)).toBe("Formulas badge, not yet earned");
        expect(badgeLabel("IF", "2026-11-12T10:00:00Z", "en-GB")).toBe(
            "IF badge, earned 12 Nov 2026",
        );
    });

    it("mixes colours like color-mix in srgb", () => {
        expect(tintHex("#000000", 50, "#ffffff")).toBe("#808080");
    });
});
