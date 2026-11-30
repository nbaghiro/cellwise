import type { Page } from "@playwright/test";

// Stand-ins for error tracking and analytics, read in the browser. Sentry's SDK posts envelopes to
// <dsn host>/api/<project>/envelope/; product analytics go to PostHog's /i/v0/e/. Every page
// answers both quietly (see fixtures.ts), and journeys catch them with page.route, so nothing
// leaves the machine.

export const SENTRY_ENVELOPE = /\/api\/\d+\/envelope\//;
export const ANALYTICS_CAPTURE = "**/i/v0/e/";

/** The stand-in DSN and PostHog settings the e2e suite builds the web app with. */
export const OBSERVABILITY_ENV = {
    VITE_SENTRY_DSN: "https://e2e@sentry.e2e.invalid/1",
    VITE_POSTHOG_KEY: "phc_e2e",
    VITE_POSTHOG_HOST: "https://posthog.e2e.invalid",
} as const;

/**
 * The stand-in hosts, which the web build's preview adds to render.yaml's connect-src. The rest of
 * its policy stays as deployed.
 */
export const OBSERVABILITY_CONNECT_SRC = [
    new URL(OBSERVABILITY_ENV.VITE_SENTRY_DSN).origin,
    OBSERVABILITY_ENV.VITE_POSTHOG_HOST,
].join(" ");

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
    await page.route(SENTRY_ENVELOPE, async (route) => {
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
    /** The event's own properties, without PostHog's $-prefixed ones. */
    props: Record<string, string>;
}

interface PostHogEvent {
    event: string;
    properties?: Record<string, unknown>;
}

/** Collects product analytics events the page sends, and answers each with 200. */
export async function catchAnalytics(page: Page): Promise<AnalyticsEvent[]> {
    const events: AnalyticsEvent[] = [];
    await page.route(ANALYTICS_CAPTURE, async (route) => {
        const body = route.request().postDataJSON() as PostHogEvent | PostHogEvent[];
        for (const { event, properties = {} } of Array.isArray(body) ? body : [body]) {
            const props = Object.entries(properties).filter(([key]) => !key.startsWith("$"));
            events.push({
                name: event,
                props: Object.fromEntries(props) as Record<string, string>,
            });
        }
        await route.fulfill({ status: 200, json: { status: "Ok" } });
    });
    return events;
}

/** Answers error reports and analytics events that no journey is catching. */
export async function quietObservability(page: Page): Promise<void> {
    await page.route(SENTRY_ENVELOPE, (route) => route.fulfill({ status: 200, json: {} }));
    await page.route(ANALYTICS_CAPTURE, (route) => route.fulfill({ status: 200, json: {} }));
}
