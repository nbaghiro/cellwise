import type { Locator, Page } from "@playwright/test";
import { ATTR, SHELL } from "../contract/testids";
import { item, tid } from "./testid";

// Shell helpers shared by the app's specs.

export const rail = (page: Page): Locator => tid(page, SHELL.rail);

export const railTab = (page: Page, screen: string): Locator =>
    item(page, SHELL.railTab, ATTR.screen, screen);

export const shellScreen = (page: Page): Locator => tid(page, SHELL.screen);

/** The current screen's h1. */
export const screenHeading = (page: Page): Locator =>
    shellScreen(page).getByRole("heading", { level: 1 });

/** True at phone width (640px and under), where the rail moves to the bottom and the location hides. */
export const isPhone = (page: Page): boolean => (page.viewportSize()?.width ?? 0) <= 640;

/** True when the window is wide enough to show the formula text (above 1000px). */
export const showsFormula = (page: Page): boolean => (page.viewportSize()?.width ?? 0) > 1000;

/** Escapes text for use inside a RegExp. */
export const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const focused = (target: Locator) => target.evaluate((el) => el === document.activeElement);

/**
 * Tabs from `from` until `target` has focus. WebKit on macOS reaches buttons only with Option+Tab
 * unless full keyboard access is on, and Linux WebKit doesn't need it, so plain Tab goes first and
 * Option+Tab is tried only when Tab never got there.
 */
export async function tabFromTo(
    page: Page,
    from: Locator,
    target: Locator,
    max = 40,
): Promise<void> {
    for (const chord of ["Tab", "Alt+Tab"]) {
        await from.focus();
        for (let i = 0; i < max && !(await focused(target)); i++) await page.keyboard.press(chord);
        if (await focused(target)) return;
    }
}
