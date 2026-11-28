// The site's names from the test-id contract in e2e/src/contract/testids.ts. Keep the two in step.
export const ATTR = {
    /** Exercise id, "unit/exercise", such as "formulas/lock-it-with-dollar". */
    exercise: "data-exercise",
    /** Exercise format id, such as "predict" or "case". */
    format: "data-format",
    /** Unit slug, such as "formulas". */
    unit: "data-unit",
    /** Plan id: "free", "pro" or "teams". */
    plan: "data-plan",
    /** Filter or segment value, such as "started". */
    value: "data-value",
    /** A component's state, such as "ok" or "on". */
    state: "data-state",
} as const;

export const SITE = {
    nav: "site-nav",
    brand: "site-brand",
    /** With ATTR.value: "features" | "units" | "pricing". */
    navLink: "site-nav-link",
    logIn: "site-log-in",
    start: "site-start",
    menuToggle: "site-menu-toggle",
    hero: "site-hero",
    headline: "site-headline",
    sub: "site-sub",
    heroSheet: "site-hero-sheet",
    /** Text mirror of the hero sheet's state: the hovered cell or the selected range. */
    heroSheetLabel: "site-hero-sheet-label",
    preview: "site-preview",
    previewFrame: "site-preview-frame",
    floats: "site-floats",
    features: "site-features",
    /** Bento cards, with ATTR.value: "checked" | "open" | "keys" | "badges" | "os" | "hints" | "cases". */
    featureCard: "site-feature-card",
    osToggle: "site-os-toggle",
    try: "site-try",
    tryGrid: "site-try-grid",
    tryStatus: "site-try-status",
    tryContinue: "site-try-continue",
    units: "site-units",
    unitsHeading: "site-units-heading",
    /** With ATTR.unit. */
    unitRow: "site-unit-row",
    pricing: "site-pricing",
    /** With ATTR.plan. */
    plan: "site-plan",
    planCta: "site-plan-cta",
    /** Segments with ATTR.value: "monthly" | "yearly". */
    interval: "site-interval",
    faq: "site-faq",
    faqItem: "site-faq-item",
    close: "site-close",
    closeStart: "site-close-start",
    closePricing: "site-close-pricing",
    footer: "site-footer",
    /** With ATTR.value set to the column: "product" | "courses" | "learn" | "teams" | "company". */
    footerColumn: "site-footer-column",
    footerLink: "site-footer-link",
    copyright: "site-copyright",
    disclaimer: "site-disclaimer",
    unitPage: "site-unit-page",
    unitPageCta: "site-unit-page-cta",
    /** With ATTR.exercise. */
    unitPageExercise: "site-unit-page-exercise",
    legal: "site-legal",
    notFound: "site-not-found",
    cookieNotice: "site-cookie-notice",
} as const;
