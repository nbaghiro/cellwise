import { iconParts } from "@cellwise/brand";
import { A, useCurrentMatches, useLocation } from "@solidjs/router";
import type { JSX } from "solid-js";
import { createEffect, createSignal, ErrorBoundary, on, onMount } from "solid-js";
import { reportError } from "../lib/sentry";
import { account } from "../state";
import { ERROR } from "../testids";
import { Svg } from "../ui/svg";

/** Keeps a screen that throws inside the shell, reports it, and offers Try again. */
export function ScreenBoundary(props: { children: JSX.Element }) {
    return (
        <ErrorBoundary
            fallback={(err: unknown, reset) => <ScreenError error={err} reset={reset} />}
        >
            {TEST_HOOK ? <ThrowHook /> : null}
            {props.children}
        </ErrorBoundary>
    );
}

function ScreenError(props: { error: unknown; reset: () => void }) {
    const location = useLocation();
    const matches = useCurrentMatches();
    onMount(() => {
        const route = matches().at(-1)?.route.originalPath ?? location.pathname;
        reportError(props.error, { route, userId: account()?.id ?? null });
    });
    // Moving to another screen starts it fresh.
    createEffect(
        on(
            () => location.pathname,
            () => {
                props.reset();
            },
            { defer: true },
        ),
    );
    return (
        <div class="page screen-error" data-testid={ERROR.root} role="alert">
            <h1>Something went wrong on this screen</h1>
            <p class="muted">Try again, and if it happens again, reload the page.</p>
            <p class="screen-error-actions">
                <button
                    type="button"
                    class="screen-error-retry"
                    data-testid={ERROR.retry}
                    onClick={() => {
                        props.reset();
                    }}
                >
                    <Svg parts={iconParts("refresh-cw")} />
                    Try again
                </button>
                <A href="/" data-testid={ERROR.home}>
                    Go to the library
                </A>
            </p>
        </div>
    );
}

const TEST_HOOK = import.meta.env.DEV || import.meta.env.MODE === "test";

// Dev and test builds only: a cellwise:e2e-throw event makes the screen throw once, on its next
// render. It's heard from the start, so an event sent while the app is still loading isn't lost.
const [armed, setArmed] = createSignal(false);
if (TEST_HOOK) window.addEventListener("cellwise:e2e-throw", () => setArmed(true));

function ThrowHook() {
    return <>{armed() ? fail() : null}</>;
}

function fail(): never {
    setArmed(false);
    throw new Error("Cellwise e2e: thrown inside the screen");
}
