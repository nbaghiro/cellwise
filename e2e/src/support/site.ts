import type { Locator, Page } from "@playwright/test";
import { ATTR, SITE } from "../contract/testids";
import { expect } from "./fixtures";
import { SITE_ROUTES } from "./routes";
import { tid } from "./testid";
import { URLS } from "../../urls";

// Helpers shared by the site and cross-app specs.

declare global {
    interface Window {
        /** Draw calls on the hero sheet's canvas, counted by SITE-HEROSHEET-08. */
        heroDraws?: number;
        /** Draw calls on the auth band's canvas, counted by AUTH-BAND-09. */
        bandDraws?: number;
        /** Stages the preview tour has posted, recorded by the SITE-PREVIEW journeys. */
        tourStages?: number[];
    }
}

/** Where the site sends visitors into the app. */
export const APP_ORIGIN = new URL(URLS.web).origin;

/** Site sections fade in on load; the static journeys run with motion off. */
export const STILL = { contextOptions: { reducedMotion: "reduce" } } as const;

export async function openHome(page: Page): Promise<void> {
    await page.goto(SITE_ROUTES.home);
    await expect(tid(page, SITE.nav)).toBeVisible();
}

/** The link's target, resolved against the page it sits on. */
export async function linkUrl(link: Locator): Promise<URL> {
    const href = await link.getAttribute("href");
    expect(href, "the link has an href").toBeTruthy();
    expect(href, "the link isn't a placeholder").not.toBe("#");
    return new URL(href ?? "", link.page().url());
}

/** Expects the link to open this path on the web app (a RegExp also sees the query). */
export async function expectAppLink(link: Locator, path: string | RegExp): Promise<URL> {
    const url = await linkUrl(link);
    expect(url.origin, url.href).toBe(APP_ORIGIN);
    if (typeof path === "string") expect(url.pathname, url.href).toBe(path);
    else expect(url.pathname + url.search, url.href).toMatch(path);
    return url;
}

/** Expects the target to be scrolled into view below the sticky nav, not under it. */
export async function expectClearOfNav(page: Page, target: Locator): Promise<void> {
    const nav = tid(page, SITE.nav);
    await expect
        .poll(async () => {
            const navBox = await nav.boundingBox();
            const box = await target.boundingBox();
            const height = page.viewportSize()?.height ?? 0;
            if (!navBox || !box) return false;
            return box.y >= navBox.y + navBox.height - 1 && box.y < height * 0.6;
        })
        .toBe(true);
}

/** The counts the home page shows: units, exercises from the units heading, and the rows. */
export async function homeCounts(page: Page): Promise<{ units: number; exercises: number }> {
    const heading = tid(page, SITE.unitsHeading);
    await expect(heading).toHaveText(/^\d+ units, \d+ exercises$/);
    const match = /^(\d+) units, (\d+) exercises$/.exec((await heading.innerText()).trim());
    return { units: Number(match?.[1]), exercises: Number(match?.[2]) };
}

/** Unit slugs in the order the home page lists them. */
export async function unitSlugs(page: Page): Promise<string[]> {
    const rows = tid(page, SITE.unitRow);
    await expect(rows.first()).toBeVisible();
    const slugs = await rows.evaluateAll(
        (els, attr) => els.map((el) => el.getAttribute(attr)),
        ATTR.unit,
    );
    return slugs.filter((slug): slug is string => Boolean(slug));
}

/** The visitor's keyboard as the site guesses it from the platform. */
export async function onMac(page: Page): Promise<boolean> {
    return page.evaluate(() => navigator.platform.includes("Mac"));
}

/** Width and height from a PNG's IHDR chunk. */
export function pngSize(png: Buffer): { width: number; height: number } {
    expect(png.subarray(1, 4).toString("ascii"), "PNG signature").toBe("PNG");
    return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export async function box(locator: Locator): Promise<Box> {
    await expect(locator).toBeVisible();
    const found = await locator.boundingBox();
    if (!found) throw new Error("The element has no box");
    return found;
}

/** A cell name such as "D4" split into its column number (A is 1) and row. */
export function cellParts(name: string): { col: number; row: number } {
    const match = /^([A-Z]+)(\d+)$/.exec(name);
    if (!match) throw new Error(`Not a cell name: ${name}`);
    const letters = match[1] ?? "";
    let col = 0;
    for (let i = 0; i < letters.length; i++) col = col * 26 + letters.charCodeAt(i) - 64;
    return { col, row: Number(match[2]) };
}

/** Text content of the elements matched, trimmed, in document order. */
export async function texts(locator: Locator): Promise<string[]> {
    return (await locator.allInnerTexts()).map((text) => text.trim());
}
