// The sign-in gate around every app page. Until the session check answers it shows a quiet wait; a
// signed-out visit goes to sign-in with the page as the return path, and a session that ends while
// the app is open does the same. If the API can't be reached at all, it says so and offers a retry.
import { iconParts, markParts } from "@cellwise/brand";
import { useLocation, useNavigate } from "@solidjs/router";
import { createEffect, Match, Switch } from "solid-js";
import type { JSX } from "solid-js";
import { checkSession, sessionKnown, sessionUnreachable } from "../account/session";
import { account } from "../state";
import { AUTH, ERROR } from "../testids";
import { Svg } from "../ui/svg";
import { AUTH_PATHS, authHref } from "./return";
import "./auth.css";

export function Gate(props: { children: JSX.Element }) {
    const location = useLocation();
    const navigate = useNavigate();
    createEffect(() => {
        if (!sessionKnown() || account() || sessionUnreachable()) return;
        const here = location.pathname + location.search + location.hash;
        navigate(authHref(AUTH_PATHS.signIn, here), { replace: true });
    });
    return (
        <Switch
            fallback={
                <div class="gate-wait" data-testid={AUTH.gateWait} aria-busy="true">
                    <Svg parts={markParts({ size: "28px" })} />
                    <span class="au-sr">Loading Cellwise</span>
                </div>
            }
        >
            <Match when={account()}>{props.children}</Match>
            <Match when={sessionUnreachable()}>
                <div class="gate-wait gate-down" data-testid={ERROR.root} role="alert">
                    <Svg parts={markParts({ size: "28px" })} />
                    <h1>Cellwise can't be reached</h1>
                    <p>Check your connection, then try again.</p>
                    <button
                        type="button"
                        class="au-btn au-submit"
                        data-testid={ERROR.retry}
                        onClick={() => {
                            checkSession().catch(() => undefined);
                        }}
                    >
                        <Svg parts={iconParts("refresh-cw")} />
                        Try again
                    </button>
                </div>
            </Match>
        </Switch>
    );
}
