// The shell's names from the test-id contract in e2e/src/contract/testids.ts. Keep the two in step.
export const SHELL = {
    root: "app-shell",
    skipLink: "shell-skip-link",
    topbar: "shell-topbar",
    brand: "shell-brand",
    location: "shell-location",
    nameBox: "shell-name-box",
    formulaText: "shell-formula-text",
    badgeCount: "shell-badge-count",
    accountButton: "shell-account-button",
    accountMenu: "shell-account-menu",
    menuProfile: "shell-menu-profile",
    rail: "shell-rail",
    railTab: "shell-rail-tab",
    screen: "shell-screen",
} as const;

export const NOTFOUND = {
    root: "not-found",
    heading: "not-found-heading",
    home: "not-found-home",
} as const;
