import * as Sentry from "@sentry/node";
import type { ErrorContext } from "./app";
import type { Config } from "./config";

export interface Reporter {
    report: (err: unknown, context: ErrorContext) => void;
    /** Sends what's queued, waiting at most `timeoutMs`. */
    flush: (timeoutMs: number) => Promise<void>;
}

const off: Reporter = { report: () => undefined, flush: () => Promise.resolve() };

/** Starts Sentry when SENTRY_DSN is set. Without it nothing is reported. */
export function initSentry(config: Config): Reporter {
    if (!config.sentry) return off;
    Sentry.init({
        dsn: config.sentry.dsn,
        environment: config.sentry.environment,
        // Errors only: no user, cookies, headers, bodies or query strings.
        dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: false,
            httpBodies: [],
            urlQueryParams: false,
        },
        tracesSampleRate: 0,
    });
    return {
        report: (err, context) => {
            Sentry.withScope((scope) => {
                scope.setTag("request_id", context.requestId);
                scope.setContext("request", { method: context.method, path: context.path });
                Sentry.captureException(err);
            });
        },
        flush: async (timeoutMs) => {
            await Sentry.close(timeoutMs);
        },
    };
}
