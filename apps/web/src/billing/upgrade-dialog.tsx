import { iconParts } from "@cellwise/brand";
import { createEffect, createSignal, For, on, onCleanup, Show } from "solid-js";
import { SITE_LINKS } from "../lib/site";
import { plan } from "../state";
import { Svg } from "../ui/svg";
import { PRICES, PRO_FEATURES, PRO_LINE, TRIAL_CTA } from "./copy";
import type { Interval } from "./copy";
import {
    busy,
    canManageBilling,
    closeUpgrade,
    dialogOpen,
    openPortal,
    problem,
    startCheckout,
    startTrial,
    trialOffered,
} from "./store";
import { BILLING } from "../testids";
import "./billing.css";

const INTERVALS: readonly { id: Interval; label: string }[] = [
    { id: "monthly", label: "Monthly" },
    { id: "yearly", label: "Yearly" },
];

/** The upgrade dialog, rendered once beside the shell and opened with openUpgrade(). */
export function UpgradeDialog() {
    const [interval, choose] = createSignal<Interval>("yearly");
    let panel: HTMLDivElement | undefined;
    let opener: HTMLElement | null = null;

    createEffect(
        on(dialogOpen, (open) => {
            if (open) {
                opener =
                    document.activeElement instanceof HTMLElement ? document.activeElement : null;
                queueMicrotask(() =>
                    panel?.querySelector<HTMLElement>("[data-autofocus]")?.focus(),
                );
            } else {
                opener?.focus();
                opener = null;
            }
        }),
    );

    const onKey = (event: KeyboardEvent) => {
        if (!dialogOpen()) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeUpgrade();
            return;
        }
        if (event.key !== "Tab" || !panel) return;
        // Focus stays inside the dialog while it's open.
        const items = [...panel.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")];
        const first = items.at(0);
        const last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    };
    document.addEventListener("keydown", onKey);
    onCleanup(() => {
        document.removeEventListener("keydown", onKey);
    });

    const onPro = () => plan() === "pro";

    return (
        <Show when={dialogOpen()}>
            <div
                class="bl-scrim"
                onClick={(event) => {
                    if (event.target === event.currentTarget) closeUpgrade();
                }}
            >
                <div
                    ref={(el) => (panel = el)}
                    class="bl-dialog"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="bl-dialog-title"
                    data-testid={BILLING.upgradeDialog}
                >
                    <button
                        type="button"
                        class="bl-close"
                        aria-label="Close"
                        onClick={() => {
                            closeUpgrade();
                        }}
                    >
                        <Svg parts={iconParts("x")} />
                    </button>
                    <Show
                        when={!onPro()}
                        fallback={
                            <>
                                <h2 id="bl-dialog-title">You're on Pro</h2>
                                <p class="bl-muted">{PRO_LINE} Thanks for supporting Cellwise.</p>
                                <div class="bl-actions">
                                    <Show
                                        when={canManageBilling()}
                                        fallback={
                                            <button
                                                type="button"
                                                class="bl-btn"
                                                data-autofocus
                                                onClick={() => {
                                                    closeUpgrade();
                                                }}
                                            >
                                                Close
                                            </button>
                                        }
                                    >
                                        <button
                                            type="button"
                                            class="bl-btn primary"
                                            data-testid={BILLING.portal}
                                            data-autofocus
                                            disabled={busy() === "portal"}
                                            onClick={() => {
                                                openPortal().catch(() => undefined);
                                            }}
                                        >
                                            <Svg parts={iconParts("credit-card")} />
                                            Manage billing
                                        </button>
                                    </Show>
                                </div>
                            </>
                        }
                    >
                        <h2 id="bl-dialog-title">Upgrade to Pro</h2>
                        <p class="bl-muted">{PRO_LINE}</p>
                        <ul class="bl-features">
                            <For each={PRO_FEATURES}>
                                {(feature) => (
                                    <li>
                                        <Svg parts={iconParts("check")} />
                                        {feature}
                                    </li>
                                )}
                            </For>
                        </ul>
                        <div class="bl-seg" role="group" aria-label="Billing">
                            <For each={INTERVALS}>
                                {(option) => (
                                    <button
                                        type="button"
                                        data-testid={BILLING.interval}
                                        data-value={option.id}
                                        aria-pressed={interval() === option.id}
                                        class={interval() === option.id ? "on" : ""}
                                        onClick={() => choose(option.id)}
                                    >
                                        {option.label}
                                    </button>
                                )}
                            </For>
                        </div>
                        <div class="bl-price">
                            <b>{PRICES[interval()].amount}</b>
                            <span class="bl-muted">{PRICES[interval()].per}</span>
                        </div>
                        <Show when={problem()}>
                            {(text) => (
                                <p class="bl-problem" role="alert">
                                    <Svg parts={iconParts("circle-alert")} />
                                    {text()}
                                </p>
                            )}
                        </Show>
                        <div class="bl-actions">
                            <Show when={trialOffered()}>
                                <button
                                    type="button"
                                    class="bl-btn"
                                    data-testid={BILLING.startTrial}
                                    data-autofocus
                                    disabled={busy() !== null}
                                    onClick={() => {
                                        startTrial().catch(() => false);
                                    }}
                                >
                                    {TRIAL_CTA}
                                </button>
                            </Show>
                            <button
                                type="button"
                                class="bl-btn primary"
                                data-testid={BILLING.checkout}
                                data-autofocus={trialOffered() ? undefined : ""}
                                disabled={busy() !== null}
                                onClick={() => {
                                    startCheckout(interval()).catch(() => undefined);
                                }}
                            >
                                Upgrade
                            </button>
                        </div>
                        <p class="bl-small bl-muted">
                            The trial needs no card. You keep every badge you earn, whichever plan
                            you're on. <a href={SITE_LINKS.pricing}>See plans</a>
                        </p>
                    </Show>
                </div>
            </div>
        </Show>
    );
}
