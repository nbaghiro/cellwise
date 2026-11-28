import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { ATTR, DONE, FMT, PLAYER, SHELL, SITE } from "../contract/testids";
import type { SurfaceId } from "../surfaces";
import { selector } from "./testid";
import { referencesOn, URLS } from "../../urls";

// Regions that change between runs (timers, animation, the tour, toasts), masked per surface so
// a snapshot only fails on a real change.
const timers = [selector(PLAYER.clock), selector(DONE.time)];
const site = [
    selector(SITE.heroSheet),
    selector(SITE.previewFrame),
    selector(SITE.floats),
    selector(SITE.featureCard, ATTR.value, "checked"),
    selector(SITE.featureCard, ATTR.value, "keys"),
];

export const MASKS: Partial<Record<SurfaceId, readonly string[]>> = {
    "APP-EXERCISE": timers,
    "APP-DONE": timers,
    "FMT-CASE": timers,
    "FMT-RUN": [selector(FMT.run.timer), selector(FMT.run.split), selector(FMT.run.best)],
    "FMT-DRILL": [selector(FMT.drill.stats), selector(FMT.drill.last)],
    "FMT-CHALLENGE": [selector(FMT.challenge.solutions)],
    "VIS-APP": [...timers, selector(SHELL.toast), selector(SHELL.syncStatus)],
    "VIS-FORMATS": [...timers, selector(FMT.run.timer), selector(FMT.drill.stats)],
    "SITE-HERO": site,
    "SITE-HEROSHEET": site,
    "SITE-PREVIEW": site,
    "SITE-BENTO": site,
    "VIS-SITE": site,
};

// The design reference for each visual surface, as paths on the server `pnpm scratchpad` runs.
export const REFERENCES: Partial<Record<SurfaceId, readonly string[]>> = {
    "VIS-APP": [
        ".scratchpad/app/index.html?screen=explore",
        ".scratchpad/app/index.html?screen=course",
        ".scratchpad/app/index.html?screen=unit",
        ".scratchpad/app/index.html?screen=exercise",
        ".scratchpad/app/index.html?screen=badges",
        ".scratchpad/app/index.html?screen=reference",
        ".scratchpad/app/index.html?screen=profile",
    ],
    "VIS-FORMATS": [".scratchpad/simple/index.html?screen=formats"],
    "VIS-BADGES": [".scratchpad/badges/index.html"],
    "VIS-SITE": [".scratchpad/site/index.html?bg=green"],
};

export interface SnapshotOptions {
    /** Snapshot one region instead of the page. */
    target?: Locator;
    fullPage?: boolean;
    /** Extra CSS selectors to mask for this one snapshot. */
    mask?: readonly string[];
    maxDiffPixelRatio?: number;
}

// The visual project turns reduced motion on in the context, before the first script reads it;
// this only waits for the fonts.
async function settle(page: Page): Promise<void> {
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
}

/**
 * Compares the page, or one region, with its stored snapshot. Snapshots are named
 * "<surface>-<name>.png" and use that surface's masks.
 */
export async function snapshot(
    page: Page,
    surface: SurfaceId,
    name: string,
    options: SnapshotOptions = {},
): Promise<void> {
    await settle(page);
    const mask = [...(MASKS[surface] ?? []), ...(options.mask ?? [])].map((css) =>
        page.locator(css),
    );
    const settings = {
        mask,
        animations: "disabled" as const,
        caret: "hide" as const,
        maxDiffPixelRatio: options.maxDiffPixelRatio ?? 0.01,
    };
    const file = `${surface}-${name}.png`;
    if (options.target) await expect(options.target).toHaveScreenshot(file, settings);
    else
        await expect(page).toHaveScreenshot(file, {
            ...settings,
            fullPage: options.fullPage ?? false,
        });
}

/**
 * Opens a design reference from .scratchpad at the current viewport and attaches its screenshot
 * to the report, so a reviewer can put it beside the product's snapshot. It needs the scratchpad
 * server (CELLWISE_E2E_REFERENCES=1 starts it); without one it notes that on the test instead.
 */
export async function attachReference(page: Page, path: string, name: string): Promise<void> {
    if (!referencesOn) {
        test.info().annotations.push({
            type: "reference",
            description: `${name} not attached: set CELLWISE_E2E_REFERENCES=1 to serve .scratchpad`,
        });
        return;
    }
    const reference = await page.context().newPage();
    await reference.setViewportSize(page.viewportSize() ?? { width: 1440, height: 900 });
    const res = await reference.goto(`${URLS.scratchpad}/${path}`);
    expect(res?.ok(), `reference ${path} answered ${String(res?.status())}`).toBe(true);
    await settle(reference);
    const body = await reference.screenshot({ animations: "disabled", caret: "hide" });
    await reference.close();
    await test.info().attach(`reference-${name}`, { body, contentType: "image/png" });
}
