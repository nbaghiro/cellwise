// The frame every auth page shares: the site's green band on the left, with the nav's solid strip
// on top and the hero's merged cells on the gridlines below it, and the form on paper on the right.
// On a phone the band shrinks to a short header above the form. The logo goes to the site's home
// page; "Back to the site" goes back to the site page that led here, or home.
import { iconParts, markParts } from "@cellwise/brand";
import { UNITS } from "@cellwise/content/outline";
import { createEffect, Show } from "solid-js";
import type { JSX } from "solid-js";
import { sessionKnown } from "../account/session";
import { SITE_LINKS, sitePageOrHome } from "../lib/site";
import { account } from "../state";
import { AUTH } from "../testids";
import { Svg } from "../ui/svg";
import { GateWait } from "./gate";
import "./auth.css";

// The launch catalogue as planned, so the line stays true while units are still being written.
const EXERCISE_COUNT = UNITS.reduce((sum, unit) => sum + unit.planned, 0);

export type AuthScreen = "sign-in" | "sign-up" | "verify" | "forgot" | "reset" | "google";

export function AuthFrame(props: {
    screen: AuthScreen;
    title: string;
    children: JSX.Element;
    /** Shows the form before the session check answers. Only the Google return page does. */
    eager?: boolean;
}) {
    createEffect(() => {
        document.title = `${props.title} · Cellwise`;
    });
    const back = sitePageOrHome(document.referrer);
    return (
        <Show when={props.eager === true || (sessionKnown() && !account())} fallback={<GateWait />}>
            <div class="au" data-testid={AUTH.root} data-screen={props.screen}>
                <header class="au-band" data-testid={AUTH.band}>
                    <div class="au-bar">
                        <a class="au-brand" href={SITE_LINKS.home} data-testid={AUTH.brand}>
                            <Svg
                                parts={markParts({
                                    size: "24px",
                                    ink: "#fff",
                                    cell: "var(--grid)",
                                    primary: "var(--primary)",
                                })}
                            />
                            <span>Cellwise</span>
                        </a>
                        <a class="au-back" href={back} data-testid={AUTH.backToSite}>
                            <Svg parts={iconParts("arrow-left")} />
                            <span>Back to the site</span>
                        </a>
                    </div>
                    <div class="au-cells">
                        <p class="au-line">
                            Excel practice in a real sheet, one short exercise at a time
                        </p>
                        <p class="au-sub">
                            {EXERCISE_COUNT} exercises from cell basics to dynamic arrays and
                            PivotTables, all open from the start. Finish one and you keep its badge.
                        </p>
                    </div>
                </header>
                <main class="au-main" id="main">
                    <div class="au-panel">{props.children}</div>
                    <footer class="au-foot">
                        <a href={SITE_LINKS.privacy}>Privacy</a>
                        <a href={SITE_LINKS.terms}>Terms</a>
                    </footer>
                </main>
            </div>
        </Show>
    );
}
