import { describe, expect, it, vi } from "vitest";
import { silent } from "./log";
import { createShutdown, type ShutdownOptions } from "./shutdown";

function setup(overrides: Partial<ShutdownOptions> = {}) {
    const order: string[] = [];
    const step = (name: string) => {
        order.push(name);
        return Promise.resolve();
    };
    const exit = vi.fn((code: number) => order.push(`exit ${String(code)}`));
    const shutdown = createShutdown({
        closeServer: () => step("server"),
        cleanup: [() => step("db"), () => step("sentry")],
        timeoutMs: 1000,
        exit,
        log: silent,
        ...overrides,
    });
    return { shutdown, order, exit };
}

describe("createShutdown", () => {
    it("closes the server, then cleans up in order, then exits 0", async () => {
        const { shutdown, order } = setup();
        await shutdown("SIGTERM");
        expect(order).toEqual(["server", "db", "sentry", "exit 0"]);
    });

    it("still runs cleanup and exits 1 when a step fails", async () => {
        const { shutdown, order } = setup({
            closeServer: () => Promise.reject(new Error("busy")),
        });
        await shutdown("SIGTERM");
        expect(order).toEqual(["db", "sentry", "exit 1"]);
    });

    it("exits 1 at once on a second signal", async () => {
        const { shutdown, exit } = setup({ closeServer: () => new Promise<void>(() => undefined) });
        const first = shutdown("SIGTERM");
        await shutdown("SIGINT");
        expect(exit).toHaveBeenCalledWith(1);
        expect(first).toBeInstanceOf(Promise);
    });

    it("exits 1 when shutdown takes longer than the timeout", async () => {
        vi.useFakeTimers();
        try {
            const { shutdown, exit } = setup({
                closeServer: () => new Promise<void>(() => undefined),
            });
            const pending = shutdown("SIGTERM");
            await vi.advanceTimersByTimeAsync(1000);
            expect(exit).toHaveBeenCalledWith(1);
            expect(pending).toBeInstanceOf(Promise);
        } finally {
            vi.useRealTimers();
        }
    });
});
