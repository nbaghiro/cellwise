// Rate limits and the plan's limits. Rate limits count requests in fixed windows in memory, which
// holds while the API runs as one process. The plan's limits decide which exercises an account
// can open: free ones for everyone, Pro ones on Pro or the trial.
import type { Plan } from "@cellwise/contract";
import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { ApiFailure } from "./errors";

export interface Rule {
    readonly max: number;
    readonly windowMs: number;
}

const MINUTE = 60_000;

export const RULES = {
    /** Sign-up, sign-in, codes and resets from one address. */
    "auth-ip": { max: 300, windowMs: 15 * MINUTE },
    /** Attempts on one email from one address. */
    "auth-email": { max: 20, windowMs: 15 * MINUTE },
    /** Opens, finishes and merges from one account. */
    progress: { max: 120, windowMs: MINUTE },
} as const satisfies Record<string, Rule>;

export type RuleName = keyof typeof RULES;

export interface Limiter {
    /** Counts one request against the key, or throws a 429 with Retry-After once over. */
    hit(c: Context, rule: RuleName, key: string): void;
}

export function createLimiter(
    rules: Record<RuleName, Rule> = RULES,
    clock: () => number = Date.now,
): Limiter {
    const windows = new Map<string, { start: number; count: number }>();
    let swept = clock();
    return {
        hit(c, rule, key) {
            const { max, windowMs } = rules[rule];
            const now = clock();
            if (now - swept > MINUTE) {
                for (const [k, w] of windows)
                    if (now - w.start >= rules[k.split(":")[0] as RuleName].windowMs)
                        windows.delete(k);
                swept = now;
            }
            const id = `${rule}:${key}`;
            const current = windows.get(id);
            const w =
                current && now - current.start < windowMs ? current : { start: now, count: 0 };
            w.count += 1;
            windows.set(id, w);
            if (w.count > max) {
                const wait = Math.max(1, Math.ceil((w.start + windowMs - now) / 1000));
                c.header("Retry-After", String(wait));
                throw new ApiFailure(429, "rate_limited");
            }
        },
    };
}

/**
 * Which address to count a caller under. Each proxy adds one entry on the right, so with N proxies
 * of ours in front, the Nth entry from the right is the first one the caller couldn't forge.
 */
export function pickIp(forwarded: string | undefined, hops: number, socket: string): string {
    if (hops <= 0) return socket;
    const entries = (forwarded ?? "")
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);
    return entries[entries.length - hops] ?? socket;
}

/** The caller's address, believing only as many forwarded entries as we have proxies. */
export function clientIp(c: Context, hops: number): string {
    let socket = "unknown";
    try {
        socket = getConnInfo(c).remote.address ?? "unknown";
    } catch {
        // Tests call the app directly, so there's no connection to ask.
    }
    return pickIp(c.req.header("x-forwarded-for"), hops, socket);
}

/** Whether a plan opens an exercise with this access. */
export const opens = (access: "free" | "pro", plan: Plan): boolean =>
    access === "free" || plan !== "free";

export function requireOpen(access: "free" | "pro", plan: Plan): void {
    if (!opens(access, plan)) throw new ApiFailure(403, "plan_required");
}
