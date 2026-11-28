import type { Page } from "@playwright/test";

// Stand-ins for error tracking and analytics, read in the browser. Sentry's SDK posts envelopes to
// <dsn host>/api/<project>/envelope/; product analytics go first-party to /api/v1/events. Journeys
// catch both with page.route and answer them, so nothing leaves the machine.

/** The message the app's test hook throws with. Dev and test builds only. */
export const THROW_MESSAGE = "Cellwise e2e: thrown inside the screen";

/**
 * Asks the current screen to throw on its next render, through the dev and test hook: the app
 * listens for this event and throws THROW_MESSAGE once.
 */
export async function throwInScreen(page: Page): Promise<void> {
    await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent("cellwise:e2e-throw"));
    });
}

export interface SentryEnvelopeEvent {
    release?: string;
    environment?: string;
    transaction?: string;
    tags?: Record<string, string>;
    request?: { url?: string };
    exception?: unknown;
    [key: string]: unknown;
}

/** Collects Sentry events the page sends, and answers each envelope with 200. */
export async function catchSentry(page: Page): Promise<SentryEnvelopeEvent[]> {
    const events: SentryEnvelopeEvent[] = [];
    await page.route(/\/api\/\d+\/envelope\//, async (route) => {
        const lines = (route.request().postData() ?? "").split("\n").filter(Boolean);
        // An envelope is a header line, then pairs of item header and payload.
        for (let i = 1; i + 1 < lines.length; i += 2) {
            const header = JSON.parse(lines[i] ?? "{}") as { type?: string };
            if (header.type === "event") {
                events.push(JSON.parse(lines[i + 1] ?? "{}") as SentryEnvelopeEvent);
            }
        }
        await route.fulfill({ status: 200, json: {} });
    });
    return events;
}

export interface AnalyticsEvent {
    name: string;
    props: Record<string, string>;
}

/** Collects product analytics events the page sends, and answers each with 204. */
export async function catchAnalytics(page: Page): Promise<AnalyticsEvent[]> {
    const events: AnalyticsEvent[] = [];
    await page.route("**/api/v1/events", async (route) => {
        const body = route.request().postDataJSON() as AnalyticsEvent | AnalyticsEvent[];
        events.push(...(Array.isArray(body) ? body : [body]));
        await route.fulfill({ status: 204 });
    });
    return events;
}
