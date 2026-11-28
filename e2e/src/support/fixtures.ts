import { test as base } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { Os } from "./keys";
import { personaProgress, settings, STORAGE } from "./progress";
import type { CatalogOutline, LocalProgress, Persona } from "./progress";

const SEEDED = "cellwise.e2e.seeded";

/**
 * Writes values into localStorage before the app's first script runs. It writes once per tab,
 * so a reload keeps whatever the app saved since, which is what persistence journeys check.
 */
async function seedStorage(page: Page, values: Record<string, string>): Promise<void> {
    await page.addInitScript(
        ([marker, entries]) => {
            try {
                if (sessionStorage.getItem(marker)) return;
                for (const [key, value] of Object.entries(entries))
                    localStorage.setItem(key, value);
                sessionStorage.setItem(marker, "1");
            } catch {
                // Storage blocked on purpose by blockStorage.
            }
        },
        [SEEDED, values] as const,
    );
}

export interface Fixtures {
    /** Seeds signed-out progress, from a persona and the catalogue outline or a full state. */
    seedProgress: (
        progress: LocalProgress | { persona: Persona; catalog: CatalogOutline },
    ) => Promise<void>;
    /** Seeds the keyboard setting. */
    setKeyboard: (os: Os) => Promise<void>;
    /** Makes localStorage throw, as in some private windows. */
    blockStorage: () => Promise<void>;
}

export const test = base.extend<Fixtures>({
    seedProgress: async ({ page }, use) => {
        await use(async (input) => {
            const progress =
                "persona" in input ? personaProgress(input.persona, input.catalog) : input;
            await seedStorage(page, { [STORAGE.progress]: JSON.stringify(progress) });
        });
    },
    setKeyboard: async ({ page }, use) => {
        await use(async (os) => {
            await seedStorage(page, { [STORAGE.settings]: JSON.stringify(settings(os)) });
        });
    },
    blockStorage: async ({ page }, use) => {
        await use(async () => {
            await page.addInitScript(() => {
                Object.defineProperty(window, "localStorage", {
                    configurable: true,
                    get() {
                        throw new DOMException("Storage is blocked", "SecurityError");
                    },
                });
            });
        });
    },
});

export { expect } from "@playwright/test";
