import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { ERROR } from "../testids";

/**
 * An exercise whose body or formats didn't arrive: Try again, or back to its unit. With `reload`
 * the app's own code is missing, usually after a deploy, so only a page reload brings it back.
 */
export function LoadFailed(
    props:
        | { readonly retry: () => void; readonly reload?: never; readonly back?: Back }
        | { readonly reload: true; readonly retry?: never; readonly back?: Back },
) {
    return (
        <div class="page exercise-failed" data-testid={ERROR.root} role="alert">
            <h1>This exercise couldn't be loaded</h1>
            <p class="muted">
                {props.reload
                    ? "Cellwise may have been updated, or the connection dropped. Reload the page to get the latest version."
                    : "Check your connection, then try again."}
            </p>
            <p class="exercise-failed-actions">
                <button
                    type="button"
                    class="exercise-failed-retry"
                    data-testid={ERROR.retry}
                    onClick={() => {
                        if (props.reload) location.reload();
                        else props.retry();
                    }}
                >
                    {props.reload ? "Reload" : "Try again"}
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

type Back = { readonly href: string; readonly label: string } | undefined;
