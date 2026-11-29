import * as Sentry from "@sentry/node";
import type { ErrorContext } from "./app";
import type { Config } from "./config";

export interface Reporter {
    report: (err: unknown, context: ErrorContext) => void;
    /** Sends what's queued, waiting at most `timeoutMs`. */
    flush: (timeoutMs: number) => Promise<void>;
    /** What the stand-in recorded, for the e2e suite. Absent on the real reporter. */
    events?: (query: EventQuery) => readonly ReportedEvent[];
}

/** An error as the stand-in keeps it: the same fields the real reporter sends. */
export interface ReportedEvent {
    release: string;
    environment: string;
    exception: { type: string; value: string };
    request: { id: string; method: string; route: string };
    user?: { id: string };
}

export interface EventQuery {
    request?: string | undefined;
    user?: string | undefined;
}

const off: Reporter = { report: () => undefined, flush: () => Promise.resolve() };

/**
 * The reporter for this process. With stand-ins on it records events in memory and sends nothing;
 * otherwise Sentry starts when SENTRY_DSN is set, and never under NODE_ENV=test.
 */
export function initSentry(config: Config): Reporter {
    if (config.standIns) return standInSentry(config);
    if (!config.sentry || config.env === "test") return off;
    Sentry.init({
        dsn: config.sentry.dsn,
        environment: config.sentry.environment,
        release: config.release,
        // Errors only: no user, cookies, headers, bodies or query strings.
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
    return {
        report: (err, context) => {
            Sentry.withScope((scope) => {
                scope.setTag("request_id", context.requestId);
                scope.setTag("route", context.route);
                scope.setContext("request", {
                    id: context.requestId,
                    method: context.method,
                    route: context.route,
                });
                if (context.userId) scope.setUser({ id: context.userId });
                Sentry.captureException(err);
            });
        },
        flush: async (timeoutMs) => {
            await Sentry.close(timeoutMs);
        },
    };
}

/**
 * Keeps the account id and drops anything else that could identify someone. The request's URL and
 * the transaction name hold the filled-in path, which can name a handle, so the route pattern takes
 * their place.
 */
export function scrub(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
    const { user, request, transaction: _path, ...rest } = event;
    const kept: Sentry.ErrorEvent = rest;
    const route = event.tags?.["route"];
    const pattern = typeof route === "string" ? route : undefined;
    if (user?.id !== undefined) kept.user = { id: String(user.id) };
    if (pattern) kept.transaction = pattern;
    if (request) {
        kept.request = {};
        if (request.method) kept.request.method = request.method;
        if (pattern) kept.request.url = pattern;
    }
    return kept;
}

const KEPT = 200;

/** Records errors in memory with the fields the real reporter would send. */
export function standInSentry(config: Pick<Config, "env" | "release">): Reporter {
    const recorded: ReportedEvent[] = [];
    return {
        report: (err, context) => {
            const error = err instanceof Error ? err : new Error(String(err));
            recorded.push({
                release: config.release,
                environment: config.env,
                exception: { type: error.name, value: error.message },
                request: { id: context.requestId, method: context.method, route: context.route },
                ...(context.userId ? { user: { id: context.userId } } : {}),
            });
            if (recorded.length > KEPT) recorded.shift();
        },
        flush: () => Promise.resolve(),
        events: (query) =>
            recorded.filter(
                (e) =>
                    (!query.request || e.request.id === query.request) &&
                    (!query.user || e.user?.id === query.user),
            ),
    };
}
