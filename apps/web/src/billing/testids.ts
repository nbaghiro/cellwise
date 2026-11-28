// Billing's names from the test-id contract in e2e/src/contract/testids.ts. Keep the two in step.
export const BILLING = {
    lock: "billing-lock",
    upgradeDialog: "billing-upgrade-dialog",
    interval: "billing-interval",
    startTrial: "billing-start-trial",
    checkout: "billing-checkout",
    portal: "billing-portal",
    status: "billing-status",
    trialDaysLeft: "billing-trial-days-left",
    success: "billing-success",
    cancelled: "billing-cancelled",
} as const;

/** The billing parts other screens render: the shell's chip and banner, settings, the player. */
export const BILLING_PARTS = {
    planChip: "shell-plan-chip",
    trialBanner: "shell-trial-banner",
    settingsPlan: "settings-plan",
    manageBilling: "settings-manage-billing",
    playerUpgrade: "player-upgrade",
    playerReadOnly: "player-read-only",
} as const;

export const BILLING_ATTR = {
    value: "data-value",
    exercise: "data-exercise",
    unit: "data-unit",
    plan: "data-plan",
} as const;
