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
 * The caller's address. Behind the host's proxy that is the last X-Forwarded-For entry, the one the
 * proxy added; earlier entries come from the client and can't be trusted.
 */
export function clientIp(c: Context): string {
    const forwarded = c.req.header("x-forwarded-for");
    const last = forwarded?.split(",").at(-1)?.trim();
    if (last) return last;
    try {
        return getConnInfo(c).remote.address ?? "unknown";
    } catch {
        return "unknown";
    }
}

/** Whether a plan opens an exercise with this access. */
export const opens = (access: "free" | "pro", plan: Plan): boolean =>
    access === "free" || plan !== "free";

export function requireOpen(access: "free" | "pro", plan: Plan): void {
    if (!opens(access, plan)) throw new ApiFailure(403, "plan_required");
}
