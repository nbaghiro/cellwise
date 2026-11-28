import { iconParts, markParts } from "@cellwise/brand";
import { A, useCurrentMatches, useLocation } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { createEffect, createMemo, createSignal, For, on, onCleanup, Show } from "solid-js";
import {
    AccountAvatar,
    AccountMenuHeader,
    AccountMenuItems,
    AccountNotice,
    AccountWatch,
    SyncStatusLine,
} from "../account/shell-parts";
import { PlanChip, TrialBanner } from "../billing";
import { SITE_LINKS } from "../lib/site";
import { nameBox, SCREENS, TABS } from "../screens";
import type { ScreenId } from "../screens";
import { account, badgeCount, findExerciseView, STORAGE_NOTICE, storageUnsaved } from "../state";
import { SHELL } from "../testids";
import { Svg } from "../ui/svg";
import { Toast } from "../ui/toast";
import "./shell.css";

export function Shell(props: RouteSectionProps) {
    const location = useLocation();
    const matches = useCurrentMatches();
    const screen = createMemo(() => {
        const info: unknown = matches().at(-1)?.route.info;
        const id = (info as { screen?: ScreenId } | undefined)?.screen ?? "not-found";
        return SCREENS[id];
    });
    // An exercise is titled with its own name, straight from the route.
    const exerciseTitle = () => {
        const params = matches().at(-1)?.params;
        if (screen().id !== "exercise" || !params) return null;
        return (
            findExerciseView(`${params["unit"] ?? ""}/${params["exercise"] ?? ""}`)?.title ?? null
        );
    };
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
        document.title = `${exerciseTitle() ?? screen().label} · Cellwise`;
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
                <SyncStatusLine />
                <A class="stat" href="/badges" data-testid={SHELL.badgeCount} title="Badges earned">
                    <Svg parts={iconParts("award")} />
                    <span>{badgeCount() === 1 ? "1 badge" : `${String(badgeCount())} badges`}</span>
                </A>
                <PlanChip />
                <AccountMenu />
            </header>
            <TrialBanner />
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
                    <Show when={storageUnsaved() && !account()}>
                        <p class="storage-notice" role="status">
                            <Svg parts={iconParts("triangle-alert")} />
                            {STORAGE_NOTICE}
                        </p>
                    </Show>
                    {props.children}
                </main>
            </div>
            <AccountWatch />
            <AccountNotice />
            <Toast />
        </div>
    );
}

function AccountMenu() {
    const [open, setOpen] = createSignal(false);
    let wrap: HTMLDivElement | undefined;
    let button: HTMLButtonElement | undefined;
    let menu: HTMLDivElement | undefined;

    const items = () => [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const focusItem = (index: number) => {
        const list = items();
        list.at(index % list.length)?.focus();
    };
    const close = (returnFocus: boolean) => {
        setOpen(false);
        if (returnFocus) button?.focus();
    };

    // The menu follows the menu button pattern: opening it focuses the first item, arrows move
    // between items, Escape closes it and returns focus, Tab closes it and moves on.
    createEffect(
        on(open, (isOpen) => {
            if (isOpen) focusItem(0);
        }),
    );

    const onPointer = (event: PointerEvent) => {
        if (wrap && event.target instanceof Node && !wrap.contains(event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape" && open()) close(true);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    onCleanup(() => {
        document.removeEventListener("pointerdown", onPointer);
        document.removeEventListener("keydown", onKey);
    });

    const onButtonKey = (event: KeyboardEvent) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        if (open()) focusItem(event.key === "ArrowDown" ? 0 : -1);
        else setOpen(true);
    };
    const onMenuKey = (event: KeyboardEvent) => {
        const list = items();
        const at = list.findIndex((item) => item === document.activeElement);
        const moves: Record<string, number> = {
            ArrowDown: at + 1,
            ArrowUp: at - 1 + list.length,
            Home: 0,
            End: list.length - 1,
        };
        const next = moves[event.key];
        if (next !== undefined) {
            event.preventDefault();
            focusItem(next);
        } else if (event.key === "Tab") {
            close(false);
        }
    };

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
                aria-controls="account-menu"
                onClick={() => setOpen(!open())}
                onKeyDown={onButtonKey}
            >
                <AccountAvatar />
                <Svg parts={iconParts("chevron-down")} />
            </button>
            <Show when={open()}>
                <div
                    ref={(el) => (menu = el)}
                    id="account-menu"
                    class="menu"
                    role="menu"
                    aria-label="Account"
                    data-testid={SHELL.accountMenu}
                    onKeyDown={onMenuKey}
                >
                    <AccountMenuHeader />
                    <A
                        class="menu-i"
                        role="menuitem"
                        href="/profile"
                        tabIndex={-1}
                        data-testid={SHELL.menuProfile}
                        onClick={() => {
                            setOpen(false);
                        }}
                    >
                        <Svg parts={iconParts("user")} />
                        <span>Profile and settings</span>
                    </A>
                    <A
                        class="menu-i"
                        role="menuitem"
                        href="/billing"
                        tabIndex={-1}
                        data-testid={SHELL.menuBilling}
                        onClick={() => {
                            setOpen(false);
                        }}
                    >
                        <Svg parts={iconParts("credit-card")} />
                        <span>Plan and billing</span>
                    </A>
                    <AccountMenuItems close={() => setOpen(false)} />
                    <div class="menu-sep" role="separator" />
                    <div class="menu-legal" role="group" aria-label="Legal">
                        <a role="menuitem" tabIndex={-1} href={SITE_LINKS.privacy}>
                            Privacy
                        </a>
                        <a role="menuitem" tabIndex={-1} href={SITE_LINKS.terms}>
                            Terms
                        </a>
                    </div>
                </div>
            </Show>
        </div>
    );
}
