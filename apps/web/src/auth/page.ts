// What every auth page does on top of its form: reads the return path, and leaves for it as soon as
// someone is signed in, whether they just signed in here or arrived signed in already.
import { useNavigate, useSearchParams } from "@solidjs/router";
import { createEffect } from "solid-js";
import { account } from "../state";
import { afterAuth, safeReturn } from "./return";

const firstValue = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function useAuthPage(): { returnTo: () => string | null; param: (key: string) => string } {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const returnTo = () => safeReturn(firstValue(params["return"]));
    createEffect(() => {
        if (account()) navigate(afterAuth(returnTo()), { replace: true });
    });
    return { returnTo, param: (key) => firstValue(params[key]) ?? "" };
}

/** A line saying what happens after the account exists, when a plan button on the site led here. */
export function planIntent(returnTo: string | null): string | null {
    if (!returnTo?.startsWith("/billing?")) return null;
    const query = new URLSearchParams(returnTo.slice("/billing?".length));
    const start = query.get("start");
    if (start === "trial") return "Your 14-day Pro trial starts as soon as you're signed in.";
    if (start !== "checkout") return null;
    const interval = query.get("interval") === "monthly" ? "monthly" : "yearly";
    return `Once you're signed in, you'll go to checkout for Pro, billed ${interval}.`;
}

/** Router state the auth pages pass to each other, so an email typed on one carries over. */
export interface AuthState {
    readonly email?: string;
    readonly note?: string;
}

export function readAuthState(state: unknown): AuthState {
    if (typeof state !== "object" || state === null) return {};
    const { email, note } = state as Record<string, unknown>;
    return {
        ...(typeof email === "string" ? { email } : {}),
        ...(typeof note === "string" ? { note } : {}),
    };
}
