import { iconParts } from "@cellwise/brand";
import { A, useSearchParams } from "@solidjs/router";
import { createEffect, createMemo, For, on, onCleanup, onMount, Show } from "solid-js";
import { account, plan, signedIn } from "../state";
import { Svg } from "../ui/svg";
import { PRO_FEATURES, planSentence } from "./copy";
import {
    busy,
    canManageBilling,
    openPortal,
    openUpgrade,
    planFacts,
    problem,
    intentFromQuery,
    refreshBilling,
    resumeAfterReturn,
    startFromLink,
    watchForPro,
} from "./store";
import { BILLING } from "../testids";
import "./billing.css";

/** /billing: the plan, where Checkout and the portal return to. */
export function BillingPage() {
    const [params, setParams] = useSearchParams();
    const returned = createMemo(() => {
        const value = params["checkout"];
        return value === "success" || value === "cancelled" ? value : null;
    });
    const confirming = () => returned() === "success" && plan() !== "pro";
    const trialStarted = () => params["trial"] === "started";

    // A plan button on the site links here with what to start.
    onMount(() => {
        const intent = intentFromQuery(params["start"], params["interval"]);
        if (!intent) {
            resumeAfterReturn().catch(() => undefined);
            return;
        }
        setParams({ start: undefined, interval: undefined }, { replace: true });
        startFromLink(intent).catch(() => undefined);
    });

    // The status is read from Stripe through the API each time the page opens for an account.
    createEffect(
        on(
            () => account()?.id,
            () => {
                refreshBilling().catch(() => undefined);
            },
        ),
    );

    // Back from Checkout before Stripe's webhook: read the account until the plan is Pro.
    createEffect(
        on(returned, (value) => {
            if (value !== "success") return;
            const stop = watchForPro();
            onCleanup(stop);
        }),
    );

    return (
        <div class="bl-page">
            <header class="bl-head">
                <h1>Plan and billing</h1>
            </header>
            <Show when={returned() === "success"}>
                <p class="bl-note good" data-testid={BILLING.success} role="status">
                    <Svg parts={iconParts("circle-check")} />
                    Thanks for upgrading. Stripe has your payment.
                </p>
            </Show>
            <Show when={trialStarted() && plan() === "trial"}>
                <p class="bl-note good" data-testid={BILLING.success} role="status">
                    <Svg parts={iconParts("circle-check")} />
                    Your Pro trial has started. Every exercise is open for the next 14 days.
                </p>
            </Show>
            <Show when={returned() === "cancelled"}>
                <p class="bl-note" data-testid={BILLING.cancelled} role="status">
                    <Svg parts={iconParts("circle-x")} />
                    Checkout was cancelled and nothing was charged.
                </p>
            </Show>
            <Show
                when={signedIn()}
                fallback={
                    <section class="bl-card" data-testid={BILLING.status}>
                        <p>You're on Free. Sign in to start the trial or upgrade to Pro.</p>
                        <div class="bl-actions">
                            <A class="bl-btn primary" href="/sign-in">
                                Sign in
                            </A>
                        </div>
                    </section>
                }
            >
                <section class="bl-card" data-testid={BILLING.status} data-plan={plan()}>
                    <p class="bl-plan">
                        {confirming()
                            ? "Your payment is confirming. This page updates as soon as it goes through."
                            : planSentence(planFacts())}
                    </p>
                    <Show when={problem()}>
                        {(text) => (
                            <p class="bl-problem" role="alert">
                                <Svg parts={iconParts("circle-alert")} />
                                {text()}
                            </p>
                        )}
                    </Show>
                    <div class="bl-actions">
                        <Show when={plan() !== "pro" && !confirming()}>
                            <button
                                type="button"
                                class="bl-btn primary"
                                onClick={() => {
                                    openUpgrade();
                                }}
                            >
                                See Pro
                            </button>
                        </Show>
                        <Show when={canManageBilling()}>
                            <button
                                type="button"
                                class="bl-btn"
                                data-testid={BILLING.portal}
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
                </section>
            </Show>
            <section class="bl-card">
                <h2>What Pro includes</h2>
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
                <p class="bl-small bl-muted">
                    If Pro ends, you keep every badge you've earned. Pro exercises go back to
                    read-only.
                </p>
            </section>
        </div>
    );
}
