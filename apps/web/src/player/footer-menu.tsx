// The footer's More menu: Reset this step, and Start over after a confirm. Neither touches an
// earned badge.
import { iconParts } from "@cellwise/brand";
import { createEffect, createSignal, on, onCleanup, Show } from "solid-js";
import { Svg } from "../ui/svg";

export interface FooterMenuProps {
    /** False once the step has passed, or when it has no sheet to reset. */
    readonly canReset: boolean;
    readonly onReset: () => void;
    readonly onStartOver: () => void;
}

export function FooterMenu(props: FooterMenuProps) {
    const [open, setOpen] = createSignal(false);
    const [confirming, setConfirming] = createSignal(false);
    let wrap: HTMLDivElement | undefined;
    let button: HTMLButtonElement | undefined;
    let menu: HTMLDivElement | undefined;
    let confirm: HTMLButtonElement | undefined;

    const items = () => [
        ...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? []),
    ];
    const close = (returnFocus: boolean) => {
        setOpen(false);
        if (returnFocus) button?.focus();
    };

    createEffect(
        on(open, (isOpen) => {
            if (isOpen) items()[0]?.focus();
        }),
    );
    createEffect(
        on(confirming, (isOn) => {
            if (isOn) confirm?.focus();
        }),
    );

    const onPointer = (event: PointerEvent) => {
        if (wrap && event.target instanceof Node && !wrap.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    onCleanup(() => {
        document.removeEventListener("pointerdown", onPointer);
    });

    const onMenuKey = (event: KeyboardEvent) => {
        const list = items();
        const at = list.findIndex((item) => item === document.activeElement);
        if (event.key === "Escape") {
            event.preventDefault();
            close(true);
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            list.at((at + step + list.length) % list.length)?.focus();
        } else if (event.key === "Tab") {
            close(false);
        }
    };

    return (
        <div class="player-menu" ref={(el) => (wrap = el)}>
            <button
                ref={(el) => (button = el)}
                type="button"
                class="btn icon"
                aria-label="More"
                aria-haspopup="menu"
                aria-expanded={open()}
                onClick={() => setOpen(!open())}
            >
                <Svg parts={iconParts("menu")} />
            </button>
            <Show when={open()}>
                <div
                    ref={(el) => (menu = el)}
                    class="player-menu-list"
                    role="menu"
                    aria-label="More"
                    onKeyDown={onMenuKey}
                >
                    <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        disabled={!props.canReset}
                        onClick={() => {
                            close(true);
                            props.onReset();
                        }}
                    >
                        <Svg parts={iconParts("rotate-ccw")} />
                        <span>Reset this step</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => {
                            setOpen(false);
                            setConfirming(true);
                        }}
                    >
                        <Svg parts={iconParts("refresh-cw")} />
                        <span>Start over</span>
                    </button>
                </div>
            </Show>
            <Show when={confirming()}>
                <div
                    class="player-confirm-scrim"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setConfirming(false);
                    }}
                >
                    <div
                        class="player-confirm"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="player-confirm-title"
                        onKeyDown={(event) => {
                            if (event.key !== "Escape") return;
                            event.preventDefault();
                            setConfirming(false);
                            button?.focus();
                        }}
                    >
                        <h2 id="player-confirm-title">Start over?</h2>
                        <p>
                            You go back to step 1 with the starting sheet, and the hints and timer
                            reset. A badge you've earned stays.
                        </p>
                        <div class="player-confirm-actions">
                            <button
                                type="button"
                                class="btn"
                                onClick={() => {
                                    setConfirming(false);
                                    button?.focus();
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                ref={(el) => (confirm = el)}
                                type="button"
                                class="btn primary"
                                onClick={() => {
                                    setConfirming(false);
                                    props.onStartOver();
                                }}
                            >
                                Start over
                            </button>
                        </div>
                    </div>
                </div>
            </Show>
        </div>
    );
}
