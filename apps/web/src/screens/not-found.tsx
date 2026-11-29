import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Show } from "solid-js";
import { NOTFOUND } from "../testids";

export interface NotFoundProps {
    /** What wasn't found, such as `There's no unit called "x".` */
    readonly detail?: string;
    /** The closest screen that does exist. */
    readonly parent?: { readonly href: string; readonly label: string };
    /** In place of "This page doesn't exist", such as for a retired exercise. */
    readonly heading?: string;
    /** Shown under the heading, such as the badge a retired exercise earned. */
    readonly children?: JSX.Element;
}

export function NotFound(props: NotFoundProps) {
    return (
        <div class="page" data-testid={NOTFOUND.root}>
            <h1 data-testid={NOTFOUND.heading}>{props.heading ?? "This page doesn't exist"}</h1>
            {props.children}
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
