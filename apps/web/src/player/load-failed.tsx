import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { ERROR } from "../testids";

/** An exercise whose body or formats didn't arrive: Try again, or back to its unit. */
export function LoadFailed(props: {
    readonly retry: () => void;
    readonly back?: { readonly href: string; readonly label: string } | undefined;
}) {
    return (
        <div class="page exercise-failed" data-testid={ERROR.root} role="alert">
            <h1>This exercise couldn't be loaded</h1>
            <p class="muted">Check your connection, then try again.</p>
            <p class="exercise-failed-actions">
                <button
                    type="button"
                    class="exercise-failed-retry"
                    data-testid={ERROR.retry}
                    onClick={() => {
                        props.retry();
                    }}
                >
                    Try again
                </button>
                <Show when={props.back}>
                    {(back) => (
                        <A href={back().href} data-testid={ERROR.home}>
                            Back to {back().label}
                        </A>
                    )}
                </Show>
            </p>
        </div>
    );
}
