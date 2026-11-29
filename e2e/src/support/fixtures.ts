import { test as base } from "@playwright/test";
import type { Page, TestInfo } from "@playwright/test";
import type { Os } from "./keys";
import { quietObservability } from "./observability";
import { FIXED_NOW, personaProgress, settings, STORAGE } from "./progress";
import type { CatalogOutline, LocalProgress, Persona } from "./progress";
import { API_ROUTES } from "./routes";
import {
    requireStandIns,
    signInAs,
    TEST_HEADERS,
    TEST_ROUTES,
    testEmail,
    toRecord,
} from "./stand-ins";
import type { Plan } from "./stand-ins";

const SEEDED = "cellwise.e2e.seeded";

const signedInPages = new WeakSet<Page>();

/** True once the page's context is signed in, so reads must come from the account. */
export const isSignedIn = (page: Page): boolean => signedInPages.has(page);

/** Who a journey runs as. auto: the app journeys sign in as Free, everything else signs out. */
export type AccountChoice = "auto" | "free" | "pro" | null;

/**
 * Journeys on the dev harness (the grid and the formats), on the site and on build output never
 * need an account. The rest of the web and visual projects open app pages, which sit behind the
 * sign-in gate.
 */
const SIGNED_OUT_SURFACES = /^(GRID|FMT|X-HARNESS|VIS-FORMATS|VIS-SITE|PERF-BUNDLE)-/;

function resolveAccount(choice: AccountChoice, pro: boolean, info: TestInfo): Plan | null {
    if (pro) return "pro";
    if (choice !== "auto") return choice;
    const project = info.project.name;
    const appProject = project.startsWith("web") || project === "visual";
    return appProject && !SIGNED_OUT_SURFACES.test(info.title) ? "free" : null;
}

/** The keyboard an account made on this device would start with. */
async function deviceKeyboard(page: Page): Promise<"mac" | "windows"> {
    const mac = await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.userAgent));
    return mac ? "mac" : "windows";
}

/**
 * Signs the page's context in through the stand-in session, on the fixed server clock, as a fresh
 * account for this test. App journeys need it, because every app page requires an account; without
 * the stand-ins the test skips.
 */
export async function signInPage(page: Page, info: TestInfo, plan: Plan): Promise<void> {
    requireStandIns();
    await page.context().setExtraHTTPHeaders({ [TEST_HEADERS.now]: FIXED_NOW.toISOString() });
    await signInAs(page.request, testEmail(info), { plan, keyboard: await deviceKeyboard(page) });
    signedInPages.add(page);
}

/** Moves the journey's account to Pro, for a single journey that plays a Pro exercise. */
export async function proWhenGated(page: Page): Promise<void> {
    const info = base.info();
    if (!isSignedIn(page)) {
        await signInPage(page, info, "pro");
        return;
    }
    await signInAs(page.request, testEmail(info), { plan: "pro", reset: false });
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
    /** Signs in as Pro instead, for spec files that play Pro exercises. */
    pro: boolean;
    /** Who the journey runs as; see AccountChoice. Auth and gate journeys set null. */
    account: AccountChoice;
}

export interface Fixtures {
    /** Writes progress into the signed-in account, from a persona and the outline or a state. */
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

/**
 * WebKit reports an API request cut short by moving to another page as an access control failure.
 * App journeys run signed in, so the plan and billing reads are often still on their way when a
 * journey moves on.
 */
const WEBKIT_CUT_SHORT = /\/api\/v1\/\S+ due to access control checks/;

export const test = base.extend<Fixtures & Options>({
    clockAt: [FIXED_NOW, { option: true }],
    allowedErrors: [[], { option: true }],
    pro: [false, { option: true }],
    account: ["auto", { option: true }],

    // Every page starts on the fixed clock, and fails its test on an uncaught error or a console
    // error, so a screen that throws can't pass on the static title alone.
    page: async (
        { page, clockAt, allowedErrors: listed, pro, account, browserName },
        use,
        info,
    ) => {
        const allowedErrors = browserName === "webkit" ? [...listed, WEBKIT_CUT_SHORT] : listed;
        if (clockAt) await page.clock.install({ time: clockAt });
        await quietObservability(page);
        const plan = resolveAccount(account, pro, info);
        if (plan) await signInPage(page, info, plan);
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
            if (!isSignedIn(page)) throw new Error("Progress lives on the account: sign in first");
            const res = await page.request.post(TEST_ROUTES.progress, { data: toRecord(progress) });
            if (res.status() !== 200)
                throw new Error(`Seeding the account's progress answered ${String(res.status())}`);
        });
    },
    setKeyboard: async ({ page }, use) => {
        await use(async (os) => {
            await seedStorage(page, { [STORAGE.settings]: JSON.stringify(settings(os)) });
            // Signed in, the account's keyboard is the one that applies, so the save must land. On
            // the harness, signed out, 401 is the only other answer.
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
