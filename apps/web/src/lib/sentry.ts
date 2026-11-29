import type * as SentryNamespace from "@sentry/browser";
import type { ErrorEvent } from "@sentry/browser";

// Error tracking, on only when VITE_SENTRY_DSN is set and never under unit tests. The SDK loads on
// its own once the app has started, so it costs nothing when it's off; errors reported before it
// arrives wait for it.

type SentryModule = typeof SentryNamespace;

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
    import("@sentry/browser")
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

/** Keeps the account id and the page's path; drops anything else that could identify someone. */
function scrub(event: ErrorEvent): ErrorEvent {
    const { user, request, ...rest } = event;
    const kept: ErrorEvent = rest;
    if (user?.id !== undefined) kept.user = { id: String(user.id) };
    if (request?.url) kept.request = { url: request.url.split(/[?#]/)[0] ?? "" };
    return kept;
}
