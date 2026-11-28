import { iconParts, markParts } from "@cellwise/brand";
import { A, useCurrentMatches, useLocation } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { createEffect, createMemo, createSignal, For, on, onCleanup, Show } from "solid-js";
import { nameBox, SCREENS, TABS } from "../screens";
import type { ScreenId } from "../screens";
import { SHELL } from "../testids";
import { Svg } from "../ui/svg";
import "./shell.css";

export function Shell(props: RouteSectionProps) {
    const location = useLocation();
    const matches = useCurrentMatches();
    const screen = createMemo(() => {
        const info: unknown = matches().at(-1)?.route.info;
        const id = (info as { screen?: ScreenId } | undefined)?.screen ?? "not-found";
        return SCREENS[id];
    });
    let main: HTMLElement | undefined;

    const focusHeading = () => {
        const heading = main?.querySelector<HTMLElement>("h1");
        if (!heading) {
            main?.focus({ preventScroll: true });
            return;
        }
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
    };

    createEffect(() => {
        document.title = `${screen().label} · Cellwise`;
    });

    // Every move to a new screen starts at the top, with focus on its heading.
    createEffect(
        on(
            () => location.pathname,
            () => {
                window.scrollTo({ top: 0 });
                main?.scrollTo({ top: 0 });
                focusHeading();
            },
            { defer: true },
        ),
    );

    const skip = (event: MouseEvent) => {
        event.preventDefault();
        focusHeading();
    };

    return (
        <div class="shell" data-testid={SHELL.root} data-focus={screen().focus ? "on" : "off"}>
            <a class="skip" href="#main" data-testid={SHELL.skipLink} onClick={skip}>
                Skip to content
            </a>
            <header class="topbar" data-testid={SHELL.topbar}>
                <A class="brand" href="/" data-testid={SHELL.brand} aria-label="Cellwise library">
                    <Svg parts={markParts({ size: "26px" })} />
                    <span>Cellwise</span>
                </A>
                <div
                    class="loc"
                    data-testid={SHELL.location}
                    title="Where you are, written as a cell address"
                >
                    <div class="nb" data-testid={SHELL.nameBox}>
                        {nameBox(screen())}
                    </div>
                    <div class="fx" aria-hidden="true">
                        fx
                    </div>
                    <div class="tx" data-testid={SHELL.formulaText}>
                        {screen().formula}
                    </div>
                </div>
                <div class="sp" />
                <A class="stat" href="/badges" data-testid={SHELL.badgeCount} title="Badges earned">
                    <Svg parts={iconParts("award")} />
                    <span>0 badges</span>
                </A>
                <AccountMenu />
            </header>
            <div class="body">
                <Show when={!screen().focus}>
                    <nav class="rail" data-testid={SHELL.rail} aria-label="Main">
                        <For each={TABS}>
                            {(tab) => {
                                const on = () => screen().tab === tab.id;
                                return (
                                    <a
                                        class="tab"
                                        href={tab.href}
                                        data-testid={SHELL.railTab}
                                        data-screen={tab.id}
                                        data-state={on() ? "on" : "off"}
                                        aria-current={on() ? "page" : undefined}
                                    >
                                        <Svg parts={iconParts(tab.icon)} />
                                        <span>{tab.label}</span>
                                    </a>
                                );
                            }}
                        </For>
                    </nav>
                </Show>
                <main
                    id="main"
                    ref={(el) => (main = el)}
                    tabIndex={-1}
                    class="screen"
                    data-testid={SHELL.screen}
                    data-screen={screen().id}
                >
                    {props.children}
                </main>
            </div>
        </div>
    );
}

function AccountMenu() {
    const [open, setOpen] = createSignal(false);
    let wrap: HTMLDivElement | undefined;
    let button: HTMLButtonElement | undefined;

    const onPointer = (event: PointerEvent) => {
        if (wrap && event.target instanceof Node && !wrap.contains(event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !open()) return;
        setOpen(false);
        button?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    onCleanup(() => {
        document.removeEventListener("pointerdown", onPointer);
        document.removeEventListener("keydown", onKey);
    });

    return (
        <div class="menuwrap" ref={(el) => (wrap = el)}>
            <button
                ref={(el) => (button = el)}
                type="button"
                class="avbtn"
                data-testid={SHELL.accountButton}
                aria-label="Account"
                aria-haspopup="menu"
                aria-expanded={open()}
                onClick={() => setOpen(!open())}
            >
                <span class="avatar">
                    <Svg parts={iconParts("user")} />
                </span>
                <Svg parts={iconParts("chevron-down")} />
            </button>
            <Show when={open()}>
                <div class="menu" role="menu" data-testid={SHELL.accountMenu}>
                    <A
                        class="menu-i"
                        role="menuitem"
                        href="/profile"
                        data-testid={SHELL.menuProfile}
                        onClick={() => setOpen(false)}
                    >
                        <Svg parts={iconParts("user")} />
                        <span>Profile and settings</span>
                    </A>
                </div>
            </Show>
        </div>
    );
}
