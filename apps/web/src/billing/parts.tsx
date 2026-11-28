// The billing pieces other screens place: the shell's plan chip and trial banner, the lock on a
// Pro exercise, the player's read-only notice and the settings plan row.
import { iconParts } from "@cellwise/brand";
import { createEffect, on, Show } from "solid-js";
import { account, isLocked, plan, signedIn, trialDaysLeft } from "../state";
import { Svg } from "../ui/svg";
import { chipLabel, daysLeft, planRow } from "./copy";
import {
    busy,
    canManageBilling,
    openPortal,
    openUpgrade,
    planFacts,
    refreshBilling,
} from "./store";
import { BILLING, BILLING_PARTS } from "./testids";
import "./billing.css";

/** The plan in the top bar. It opens the upgrade dialog, which says so when you're on Pro. */
export function PlanChip() {
    return (
        <button
            type="button"
            class="bl-chip"
            data-testid={BILLING_PARTS.planChip}
            data-plan={plan()}
            aria-label={`Plan: ${chipLabel(plan())}`}
            aria-haspopup="dialog"
            onClick={() => {
                openUpgrade();
            }}
        >
            {chipLabel(plan())}
        </button>
    );
}

/** Shown under the top bar while a trial runs. */
export function TrialBanner() {
    return (
        <Show when={plan() === "trial"}>
            <div class="bl-banner" data-testid={BILLING_PARTS.trialBanner} role="status">
                <Svg parts={iconParts("sparkles")} />
                <span>
                    Pro trial:{" "}
                    <b data-testid={BILLING.trialDaysLeft}>{daysLeft(trialDaysLeft())}</b>. Every
                    exercise is open until it ends.
                </span>
                <button
                    type="button"
                    class="bl-link"
                    onClick={() => {
                        openUpgrade();
                    }}
                >
                    Upgrade
                </button>
            </div>
        </Show>
    );
}

/**
 * The Pro label on a locked exercise. It keeps the exercise in the list and opens the upgrade
 * dialog instead of the exercise. Render it only while isLocked(access) is true.
 */
export function ProLock(props: { exercise?: string; unit?: string }) {
    return (
        <button
            type="button"
            class="bl-lock"
            data-testid={BILLING.lock}
            data-exercise={props.exercise}
            data-unit={props.unit}
            aria-label="Pro exercise: see what Pro includes"
            onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                openUpgrade();
            }}
        >
            <Svg parts={iconParts("lock")} />
            Pro
        </button>
    );
}

/** True when the player should show this exercise without running its checks. */
export const readOnly = (access: "free" | "pro"): boolean => isLocked(access);

/**
 * Above the task when the exercise is read-only: a Pro exercise on Free, or one finished on Pro
 * after the plan ended. The badge stays earned either way.
 */
export function ReadOnlyNotice(props: { finished: boolean }) {
    return (
        <div class="bl-readonly" data-testid={BILLING_PARTS.playerReadOnly} role="note">
            <Svg parts={iconParts("eye")} />
            <p>
                {props.finished
                    ? "You finished this with Pro, and the badge is yours to keep. The task and sheet are read-only on Free."
                    : "This is a Pro exercise. You can read the task and the sheet; checks run once you upgrade."}
            </p>
            <a
                class="bl-btn primary small"
                href="/billing"
                data-testid={BILLING_PARTS.playerUpgrade}
                onClick={(event) => {
                    event.preventDefault();
                    openUpgrade();
                }}
            >
                Upgrade
            </a>
        </div>
    );
}

/** The plan row on settings: the plan, its days or dates, and Manage billing with a customer. */
export function PlanRow() {
    // The account can arrive after the row mounts, so the status loads whenever it changes.
    createEffect(
        on(
            () => account()?.id,
            () => {
                refreshBilling().catch(() => undefined);
            },
        ),
    );
    return (
        <div class="bl-row">
            <span data-testid={BILLING_PARTS.settingsPlan}>{planRow(planFacts())}</span>
            <Show
                when={signedIn() && canManageBilling()}
                fallback={
                    <Show when={plan() !== "pro"}>
                        <button
                            type="button"
                            class="bl-btn small"
                            onClick={() => {
                                openUpgrade();
                            }}
                        >
                            See plans
                        </button>
                    </Show>
                }
            >
                <button
                    type="button"
                    class="bl-btn small"
                    data-testid={BILLING_PARTS.manageBilling}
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
    );
}
