import type { Log } from "./log";

export interface ShutdownOptions {
    /** Stops accepting connections and resolves once open requests finish. */
    closeServer: () => Promise<void>;
    /** Run in order after the server closes, such as closing the database. */
    cleanup: (() => Promise<void>)[];
    timeoutMs: number;
    exit: (code: number) => void;
    log: Log;
}

/** Returns a handler for SIGTERM and SIGINT. A second signal, or the timeout, exits at once. */
export function createShutdown(options: ShutdownOptions) {
    let started = false;
    return async (signal: string): Promise<void> => {
        if (started) {
            options.exit(1);
            return;
        }
        started = true;
        options.log({ level: "info", msg: "Shutting down.", signal });
        const timer = setTimeout(() => {
            options.log({ level: "error", msg: "Shutdown timed out." });
            options.exit(1);
        }, options.timeoutMs);
        timer.unref();
        let code = 0;
        try {
            await options.closeServer();
        } catch (err) {
            code = 1;
            options.log({ level: "error", msg: "Server didn't close.", error: String(err) });
        }
        for (const task of options.cleanup) {
            try {
                await task();
            } catch (err) {
                code = 1;
                options.log({ level: "error", msg: "Cleanup failed.", error: String(err) });
            }
        }
        clearTimeout(timer);
        options.exit(code);
    };
}
