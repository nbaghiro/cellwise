import { test as base } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { Os } from "./keys";
import { isLive } from "./pending";
import { FIXED_NOW, personaProgress, settings, STORAGE } from "./progress";
import type { CatalogOutline, LocalProgress, Persona } from "./progress";
import { API_ROUTES } from "./routes";
import { requireStandIns, signInAs, TEST_HEADERS, testEmail } from "./stand-ins";

const SEEDED = "cellwise.e2e.seeded";

const signedInPages = new WeakSet<Page>();

/** True once proWhenGated signed this page's context in, so reads must come from the account. */
export const isSignedIn = (page: Page): boolean => signedInPages.has(page);

/**
 * The app journeys play "Lock it with $", which is a Pro exercise. Until plan limits exist they
 * run signed out; once BILL-GATE or API-CONTENT is live, this signs the context in as Pro first,
 * so the journeys keep testing the player rather than the paywall. Seeded browser progress then
 * reaches the account through the first sign-in merge (ACCT-MERGE). It needs the stand-ins, so
 * without them the test skips.
 */
export async function proWhenGated(page: Page): Promise<void> {
    if (!isLive("BILL-GATE") && !isLive("API-CONTENT")) return;
    requireStandIns();
    await page.context().setExtraHTTPHeaders({ [TEST_HEADERS.now]: FIXED_NOW.toISOString() });
    // The account starts with this device's keyboard, as one made on it would.
    const mac = await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.userAgent));
    await signInAs(page.request, testEmail(base.info(), "pro"), {
        plan: "pro",
        keyboard: mac ? "mac" : "windows",
    });
    signedInPages.add(page);
}

/**
 * Writes values into localStorage before the app's first script runs. Each seed writes once per
 * tab under its own marker, so a reload keeps whatever the app saved since (which is what
 * persistence journeys check) and several seeds in one test don't cancel each other out.
 */
async function seedStorage(page: Page, values: Record<string, string>): Promise<void> {
    const marker = `${SEEDED}:${Object.keys(values).sort().join(",")}`;
    await page.addInitScript(
        ([key, entries]) => {
            try {
                if (sessionStorage.getItem(key)) return;
                for (const [name, value] of Object.entries(entries))
                    localStorage.setItem(name, value);
                sessionStorage.setItem(key, "1");
            } catch {
                // Storage blocked on purpose by blockStorage.
            }
        },
        [marker, values] as const,
    );
}

export interface Options {
    /**
     * The browser's clock at the start of every test: the same fixed date the personas count back
     * from. Time then runs on from there; timer journeys move it with page.clock.runFor(). Null
     * leaves the real clock.
     */
    clockAt: Date | null;
    /** Page errors and console errors a test expects, which don't fail it. */
    allowedErrors: readonly (string | RegExp)[];
    /** Runs proWhenGated before the test, for spec files that play Pro exercises signed out. */
    pro: boolean;
}

export interface Fixtures {
    /** Seeds signed-out progress, from a persona and the catalogue outline or a full state. */
    seedProgress: (
        progress: LocalProgress | { persona: Persona; catalog: CatalogOutline },
    ) => Promise<void>;
    /** Seeds the keyboard setting. */
    setKeyboard: (os: Os) => Promise<void>;
    /**
     * Seeds the random source that shuffles token banks, orders drills, changes challenge inputs
     * and feeds RAND, so a journey can name what it expects. Dev and test builds only.
     */
    seedRandom: (seed: number) => Promise<void>;
    /** Makes localStorage throw, as in some private windows. */
    blockStorage: () => Promise<void>;
}

const allowed = (text: string, list: Options["allowedErrors"]) =>
    list.some((entry) => (typeof entry === "string" ? text.includes(entry) : entry.test(text)));

export const test = base.extend<Fixtures & Options>({
    clockAt: [FIXED_NOW, { option: true }],
    allowedErrors: [[], { option: true }],
    pro: [false, { option: true }],

    // Every page starts on the fixed clock, and fails its test on an uncaught error or a console
    // error, so a screen that throws can't pass on the static title alone.
    page: async ({ page, clockAt, allowedErrors, pro }, use) => {
        if (clockAt) await page.clock.install({ time: clockAt });
        if (pro) await proWhenGated(page);
        const errors: string[] = [];
        page.on("pageerror", (error) => {
            if (!allowed(error.message, allowedErrors)) errors.push(`pageerror: ${error.message}`);
        });
        page.on("console", (message) => {
            if (message.type() !== "error") return;
            const text = `${message.text()} ${message.location().url}`;
            if (!allowed(text, allowedErrors)) errors.push(`console: ${text}`);
        });
        await use(page);
        if (errors.length) throw new Error(`The page reported errors:\n${errors.join("\n")}`);
    },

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
            // Signed in as Pro (proWhenGated), the account's keyboard is the one that applies, so
            // the save must land. Signed out, 401 is the only other answer.
            const res = await page.request.patch(API_ROUTES.me, {
                data: { keyboard: os === "mac" ? "mac" : "windows" },
                failOnStatusCode: false,
            });
            const expected = isSignedIn(page) ? [200] : [200, 401];
            if (!expected.includes(res.status()))
                throw new Error(`Setting the account keyboard answered ${String(res.status())}`);
        });
    },
    seedRandom: async ({ page }, use) => {
        await use(async (seed) => {
            await seedStorage(page, { [STORAGE.seed]: String(seed) });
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
