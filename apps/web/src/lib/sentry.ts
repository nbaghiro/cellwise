import type * as SentrySdk from "./sentry-sdk";
import type { ErrorEvent } from "@sentry/browser";

// Error tracking, on only when VITE_SENTRY_DSN is set and never under unit tests. The SDK loads on
// its own once the app has started, so it costs nothing when it's off; errors reported before it
// arrives wait for it.

type SentryModule = typeof SentrySdk;

export interface ErrorScope {
    /** The route pattern, such as /exercise/:unit/:exercise, never the filled-in path. */
    readonly route: string;
    /** The signed-in account, by id only. */
    readonly userId: string | null;
}

const env = import.meta.env;
const dsn = env.MODE === "test" ? undefined : (env["VITE_SENTRY_DSN"] as string | undefined);

let sdk: SentryModule | null = null;
const waiting: [unknown, ErrorScope][] = [];

export function initSentry(): void {
    if (!dsn) return;
    import("./sentry-sdk")
        .then((Sentry) => {
            Sentry.init({
                dsn,
                environment: (env["VITE_SENTRY_ENVIRONMENT"] as string | undefined) ?? env.MODE,
                release: env["VITE_CELLWISE_RELEASE"] as string | undefined,
                // Breadcrumbs could carry what was typed or clicked, so they stay off.
                integrations: (all) => all.filter((i) => i.name !== "Breadcrumbs"),
                dataCollection: {
                    userInfo: false,
                    cookies: false,
                    httpHeaders: false,
                    httpBodies: [],
                    urlQueryParams: false,
                },
                beforeSend: scrub,
                tracesSampleRate: 0,
            });
            sdk = Sentry;
            for (const [err, scope] of waiting.splice(0)) send(Sentry, err, scope);
        })
        .catch(() => undefined);
}

/** Sends an error caught by a screen. Does nothing when error tracking is off. */
export function reportError(err: unknown, scope: ErrorScope): void {
    if (!dsn) return;
    if (sdk) send(sdk, err, scope);
    else waiting.push([err, scope]);
}

function send(Sentry: SentryModule, err: unknown, scope: ErrorScope): void {
    Sentry.withScope((s) => {
        s.setTag("route", scope.route);
        if (scope.userId) s.setUser({ id: scope.userId });
        Sentry.captureException(err);
    });
}

/**
 * Keeps the account id and the page's route pattern; drops anything else that could identify
 * someone. Errors caught outside a screen have no route tag, so their path is masked instead.
 */
export function scrub(event: ErrorEvent): ErrorEvent {
    const { user, request, transaction, ...rest } = event;
    const kept: ErrorEvent = rest;
    const route = event.tags?.["route"];
    if (user?.id !== undefined) kept.user = { id: String(user.id) };
    if (typeof route === "string") kept.request = { url: route };
    else if (request?.url) kept.request = { url: maskPath(request.url) };
    if (transaction) kept.transaction = typeof route === "string" ? route : maskPath(transaction);
    return kept;
}

/** The path of a URL, with the parts that can name someone swapped for their pattern. */
export function maskPath(url: string): string {
    const path = url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, "").split(/[?#]/)[0] ?? "";
    return path.replace(/^\/u\/[^/]+/, "/u/:handle") || "/";
}
