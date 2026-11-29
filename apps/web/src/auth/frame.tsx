// The frame every auth page shares: the site's green band with its gridlines on the left, and the
// form on paper on the right. On a phone the band shrinks to a short header above the form. The logo
// and "Back to the site" both go to the marketing site.
import { iconParts, markParts } from "@cellwise/brand";
import { createEffect } from "solid-js";
import type { JSX } from "solid-js";
import { SITE_LINKS } from "../lib/site";
import { AUTH } from "../testids";
import { Svg } from "../ui/svg";
import "./auth.css";

export type AuthScreen = "sign-in" | "sign-up" | "verify" | "forgot" | "reset" | "google";

export function AuthFrame(props: { screen: AuthScreen; title: string; children: JSX.Element }) {
    createEffect(() => {
        document.title = `${props.title} · Cellwise`;
    });
    return (
        <div class="au" data-testid={AUTH.root} data-screen={props.screen}>
            <header class="au-band" data-testid={AUTH.band}>
                <div class="au-bar">
                    <a class="au-brand" href={SITE_LINKS.home} data-testid={AUTH.brand}>
                        <Svg
                            parts={markParts({
                                size: "24px",
                                ink: "#fff",
                                cell: "rgba(255, 255, 255, 0.25)",
                                primary: "#fff",
                            })}
                        />
                        <span>Cellwise</span>
                    </a>
                    <a class="au-back" href={SITE_LINKS.home} data-testid={AUTH.backToSite}>
                        <Svg parts={iconParts("arrow-left")} />
                        <span>Back to the site</span>
                    </a>
                </div>
                <p class="au-line">Excel practice in a real sheet, one short exercise at a time</p>
                <div class="au-sel" aria-hidden="true">
                    <span class="au-tag">B20:D23 Count 12</span>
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
    );
}
