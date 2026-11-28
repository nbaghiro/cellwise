import type { Locator, Page } from "@playwright/test";
import { expect } from "../../src/support";

// Accessibility measurements shared by the app and site specs. Contrast follows Tondo's contrast
// spec: each visible text node against the first solid background behind it, WCAG luminance.

export interface ContrastOptions {
    /** CSS selector to measure inside; the whole body by default. */
    root?: string;
    /** CSS selectors whose text carries its own colours, such as badge art or sheet data. */
    skip?: string;
}

/** Text nodes under 4.5:1 (3:1 for large text), as "tag "text" ratio" lines. */
export async function lowContrast(page: Page, options: ContrastOptions = {}): Promise<string[]> {
    return page.evaluate(
        ({ root, skip }) => {
            const parse = (value: string) => {
                const parts = value.match(/[\d.]+/g)?.map(Number) ?? [];
                return { r: parts[0] ?? 0, g: parts[1] ?? 0, b: parts[2] ?? 0, a: parts[3] ?? 1 };
            };
            const luminance = (c: { r: number; g: number; b: number }) => {
                const linear = (v: number) => {
                    const s = v / 255;
                    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
                };
                return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
            };
            const found = new Set<string>();
            const scope = document.querySelector(root) ?? document.body;
            const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                const element = node.parentElement;
                if (!element || !node.textContent?.trim()) continue;
                if (skip && element.closest(skip)) continue;
                const style = getComputedStyle(element);
                const box = element.getBoundingClientRect();
                if (style.visibility !== "visible" || !box.width || !box.height) continue;
                if (style.opacity === "0" || ["SCRIPT", "STYLE"].includes(element.tagName))
                    continue;
                if (element.closest("[disabled], [aria-hidden='true']")) continue;
                let behind = { r: 255, g: 255, b: 255, a: 1 };
                let painted = false;
                for (let at: Element | null = element; at; at = at.parentElement) {
                    const own = getComputedStyle(at);
                    if (own.backgroundImage !== "none") painted = true;
                    const colour = parse(own.backgroundColor);
                    if (colour.a === 1 && own.backgroundColor !== "rgba(0, 0, 0, 0)") {
                        behind = colour;
                        break;
                    }
                }
                if (painted) continue;
                const [a, b] = [luminance(parse(style.color)), luminance(behind)].sort(
                    (x, y) => y - x,
                );
                const ratio = ((a ?? 0) + 0.05) / ((b ?? 0) + 0.05);
                const size = parseFloat(style.fontSize);
                const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
                if (ratio < (large ? 3 : 4.5)) {
                    const name = element.tagName.toLowerCase();
                    found.add(
                        `${name} "${node.textContent.trim().slice(0, 30)}" ${ratio.toFixed(2)}`,
                    );
                }
            }
            return [...found];
        },
        { root: options.root ?? "body", skip: options.skip ?? "" },
    );
}

/**
 * The contrast between a colour property of an element (outline, border, stroke) and the solid
 * background behind the element, for non-text contrast (3:1).
 */
export async function edgeContrast(
    target: Locator,
    property: "outlineColor" | "borderTopColor" | "stroke" | "backgroundColor",
): Promise<number> {
    return target.evaluate((element, prop) => {
        const parse = (value: string) => {
            const parts = value.match(/[\d.]+/g)?.map(Number) ?? [];
            return { r: parts[0] ?? 0, g: parts[1] ?? 0, b: parts[2] ?? 0, a: parts[3] ?? 1 };
        };
        const luminance = (c: { r: number; g: number; b: number }) => {
            const linear = (v: number) => {
                const s = v / 255;
                return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            };
            return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
        };
        const edge = parse(getComputedStyle(element)[prop]);
        let behind = { r: 255, g: 255, b: 255, a: 1 };
        for (let at: Element | null = element.parentElement; at; at = at.parentElement) {
            const colour = parse(getComputedStyle(at).backgroundColor);
            if (colour.a === 1 && getComputedStyle(at).backgroundColor !== "rgba(0, 0, 0, 0)") {
                behind = colour;
                break;
            }
        }
        const [a, b] = [luminance(edge), luminance(behind)].sort((x, y) => y - x);
        return ((a ?? 0) + 0.05) / ((b ?? 0) + 0.05);
    }, property);
}

/** True when the focused element shows a focus indicator: an outline or a box shadow. */
export async function expectFocusVisible(page: Page): Promise<void> {
    const shown = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return "nothing focused";
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        if (!box.width || !box.height) return `${element.tagName} has no size`;
        const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
        const shadow = style.boxShadow !== "none";
        return outline || shadow ? "" : `${element.tagName} shows no focus ring`;
    });
    expect(shown, "focus is visible").toBe("");
}

/** Presses Tab until the target has focus, failing after `max` presses. */
export async function tabTo(page: Page, target: Locator, max = 80, shift = false): Promise<void> {
    for (let i = 0; i < max; i++) {
        if (await target.evaluate((el) => el === document.activeElement)) return;
        await page.keyboard.press(shift ? "Shift+Tab" : "Tab");
        await expectFocusVisible(page);
    }
    await expect(target).toBeFocused();
}

export interface Stop {
    tag: string;
    label: string;
    region: string;
    x: number;
    y: number;
    width: number;
    height: number;
    visible: boolean;
}

/**
 * The focus stops met while pressing Tab `count` times from the top of the page, each with the
 * first of `regions` (test ids) it sits in.
 */
export async function tabStops(page: Page, count: number, regions: string[]): Promise<Stop[]> {
    const stops: Stop[] = [];
    for (let i = 0; i < count; i++) {
        await page.keyboard.press("Tab");
        const stop = await page.evaluate((ids) => {
            const element = document.activeElement;
            if (!element || element === document.body) return null;
            const box = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            const region = ids.find((id) => element.closest(`[data-testid="${id}"]`)) ?? "page";
            return {
                tag: element.tagName.toLowerCase(),
                label: (element.getAttribute("aria-label") ?? element.textContent)
                    .trim()
                    .slice(0, 40),
                region,
                x: box.x + window.scrollX,
                y: box.y + window.scrollY,
                width: box.width,
                height: box.height,
                visible: style.visibility === "visible" && box.width > 0 && box.height > 0,
            };
        }, regions);
        if (stop) stops.push(stop);
    }
    return stops;
}

/** True when the page scrolls sideways. */
export async function scrollsSideways(page: Page): Promise<boolean> {
    return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
}
