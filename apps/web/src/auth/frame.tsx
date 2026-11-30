// The frame every auth page shares: the site's green band on the left, drawn as a live sheet with
// the mark in its top strip and the product line in two merged cells, and the form on paper on the
// right. On a phone the band shrinks to a short header above the form. The logo goes to the site's
// home page; "Back to the site" goes back to the site page that led here, or home.
import { iconParts, markParts } from "@cellwise/brand";
import { UNITS } from "@cellwise/content/outline";
import { mountBandSheet } from "@cellwise/grid/band";
import { useLocation, useNavigate } from "@solidjs/router";
import { createEffect, createSignal, lazy, onCleanup, onMount, Show } from "solid-js";
import type { JSX } from "solid-js";
import { sessionKnown } from "../account/session";
import { SITE_LINKS, sitePageOrHome } from "../lib/site";
import { account } from "../state";
import { AUTH } from "../testids";
import { Svg } from "../ui/svg";
import { GateWait } from "./gate";
import { AUTH_PATHS } from "./return";
import "./auth.css";

// The launch catalogue as planned, so the line stays true while units are still being written.
const EXERCISE_COUNT = UNITS.reduce((sum, unit) => sum + unit.planned, 0);

export type AuthScreen = "sign-in" | "sign-up" | "verify" | "forgot" | "reset" | "google";

/** An account from VITE_DEMO_ACCOUNTS, chosen in the picker to fill the sign-in form. */
export interface PickedAccount {
    readonly email: string;
    readonly password: string;
}

// The picker and its list load only when a build sets VITE_DEMO_ACCOUNTS; otherwise this is false
// and neither reaches the bundle.
const AccountPicker = import.meta.env.VITE_ACCOUNT_PICKER
    ? lazy(() => import("./account-picker"))
    : null;

let carriedPick: PickedAccount | null = null;

/** An account picked on another auth page, for the sign-in form to fill in once. */
export function takePickedAccount(): PickedAccount | null {
    const pick = carriedPick;
    carriedPick = null;
    return pick;
}

function Band() {
    let band: HTMLElement | undefined;
    let canvas: HTMLCanvasElement | undefined;
    let label: HTMLSpanElement | undefined;
    let brand: HTMLAnchorElement | undefined;
    let line: HTMLParagraphElement | undefined;
    let sub: HTMLParagraphElement | undefined;
    const back = sitePageOrHome(document.referrer);

    onMount(() => {
        if (!band || !canvas || !brand || !line || !sub) return;
        const tokens = getComputedStyle(document.documentElement);
        const sheet = mountBandSheet({
            host: band,
            canvas,
            label: label ?? null,
            merged: [line, sub],
            anchor: brand,
            fill: getComputedStyle(band).backgroundColor,
            ink: tokens.getPropertyValue("--ink").trim(),
            gridlines: "rgba(255,255,255,.06)",
            skip: "a, button",
        });
        onCleanup(() => {
            sheet.destroy();
        });
    });

    return (
        <header class="au-band" data-testid={AUTH.band} ref={(el) => (band = el)}>
            <canvas
                class="au-sheet"
                data-testid={AUTH.bandSheet}
                aria-hidden="true"
                ref={(el) => (canvas = el)}
            />
            <span
                class="au-sr"
                data-testid={AUTH.bandSheetLabel}
                aria-hidden="true"
                ref={(el) => (label = el)}
            />
            <div class="au-bar">
                <a
                    class="au-brand"
                    href={SITE_LINKS.home}
                    data-testid={AUTH.brand}
                    ref={(el) => (brand = el)}
                >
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
                <p class="au-line" data-testid={AUTH.bandLine} ref={(el) => (line = el)}>
                    Excel practice in a real sheet, one short exercise at a time
                </p>
                <p class="au-sub" data-testid={AUTH.bandSub} ref={(el) => (sub = el)}>
                    {EXERCISE_COUNT} exercises from cell basics to dynamic arrays and PivotTables,
                    all open from the start. Finish one and you keep its badge.
                </p>
            </div>
        </header>
    );
}

export function AuthFrame(props: {
    screen: AuthScreen;
    title: string;
    children: JSX.Element;
    /** Shows the form before the session check answers. Only the Google return page does. */
    eager?: boolean;
    /** Fills the form with an account from the picker. Other pages carry it to sign-in. */
    onPick?: (account: PickedAccount) => void;
}) {
    createEffect(() => {
        document.title = `${props.title} · Cellwise`;
    });
    const navigate = useNavigate();
    const location = useLocation();
    const [picking, setPicking] = createSignal(false);

    onMount(() => {
        if (!AccountPicker) return;
        // Cmd+Shift+D on a Mac, Ctrl+Shift+D elsewhere.
        const open = (event: KeyboardEvent) => {
            const modifier = event.metaKey || event.ctrlKey;
            if (!modifier || !event.shiftKey || event.altKey || event.code !== "KeyD") return;
            event.preventDefault();
            setPicking(true);
        };
        addEventListener("keydown", open);
        onCleanup(() => {
            removeEventListener("keydown", open);
        });
    });

    const pick = (chosen: PickedAccount) => {
        setPicking(false);
        if (props.onPick) {
            props.onPick(chosen);
            return;
        }
        carriedPick = chosen;
        navigate(`${AUTH_PATHS.signIn}${location.search}`);
    };

    return (
        <Show when={props.eager === true || (sessionKnown() && !account())} fallback={<GateWait />}>
            <div class="au" data-testid={AUTH.root} data-screen={props.screen}>
                <Band />
                <main class="au-main" id="main">
                    <div class="au-panel">{props.children}</div>
                    <footer class="au-foot">
                        <a href={SITE_LINKS.privacy}>Privacy</a>
                        <a href={SITE_LINKS.terms}>Terms</a>
                    </footer>
                </main>
            </div>
            <Show when={AccountPicker && picking() ? AccountPicker : null}>
                {(Picker) => {
                    const Component = Picker();
                    return (
                        <Component
                            onPick={pick}
                            onClose={() => {
                                setPicking(false);
                            }}
                        />
                    );
                }}
            </Show>
        </Show>
    );
}
