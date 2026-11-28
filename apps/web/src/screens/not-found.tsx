import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { NOTFOUND } from "../testids";

export interface NotFoundProps {
    /** What wasn't found, such as `There's no unit called "x".` */
    readonly detail?: string;
    /** The closest screen that does exist. */
    readonly parent?: { readonly href: string; readonly label: string };
}

export function NotFound(props: NotFoundProps) {
    return (
        <div class="page" data-testid={NOTFOUND.root}>
            <h1 data-testid={NOTFOUND.heading}>This page doesn't exist</h1>
            <p class="muted">
                {props.detail ?? "There's nothing at this address."} The library has every exercise.
            </p>
            <p>
                <Show
                    when={props.parent}
                    fallback={
                        <A href="/" data-testid={NOTFOUND.home}>
                            Go to the library
                        </A>
                    }
                >
                    {(parent) => (
                        <A href={parent().href} data-testid={NOTFOUND.home}>
                            Back to {parent().label}
                        </A>
                    )}
                </Show>
            </p>
        </div>
    );
}
