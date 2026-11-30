// The data-testid contract. The web app and the site put these names on the regions and controls
// the journeys in .docs/e2e-surfaces.md touch, and the suite finds them only by these names.
// Renaming one is a contract change: update it here and in the app in the same commit.
//
// Lists use one test id for every item, and tell items apart with a data attribute from ATTR, so
// the names stay a closed set. This file imports nothing, so any workspace can use it.

/** Data attributes that identify an item in a list, or report a state, next to a test id. */
export const ATTR = {
    /** Cell address on a grid cell, such as "B2". */
    addr: "data-addr",
    /** Course id, such as "starter". */
    course: "data-course",
    /** Unit slug, such as "formulas". */
    unit: "data-unit",
    /** Exercise id, "unit/exercise", such as "formulas/lock-it-with-dollar". */
    exercise: "data-exercise",
    /** Exercise format id, such as "predict" or "case". */
    format: "data-format",
    /** Screen id on the shell, such as "library". */
    screen: "data-screen",
    /** Zero-based step index in an exercise. */
    step: "data-step",
    /** Option index in a choice, predict or explore question. */
    option: "data-option",
    /** Function name in the reference, such as "SUMIFS". */
    fn: "data-fn",
    /** Shortcut id in a drill, such as "fill". */
    shortcut: "data-shortcut",
    /** Plan id: "free", "pro" or "teams". */
    plan: "data-plan",
    /** Filter or segment value, such as "started". */
    value: "data-value",
    /** Badge kind: "exercise", "unit" or "course". */
    badge: "data-badge",
    /** Badge size in pixels. */
    size: "data-size",
    /** Pivot field or zone name, such as "Region" or "rows". */
    field: "data-field",
    zone: "data-zone",
    /**
     * State of an item. Values used: "earned" | "not-yet" (badges), "done" | "now" | "todo"
     * (steps), "ok" | "bad" | "idle" | "live" (feedback), "on" | "off" (toggles and segments),
     * "started" | "new" | "complete" (units and exercises), "locked" (plan gate),
     * "ok" | "wrong" | "target" | "suspect" (grid cell marks), "fitting" | "ready" (GRID.root,
     * "ready" once the sheet has sized itself and takes input).
     */
    state: "data-state",
    /** Misses counted so far in the exercise, on PLAYER.root, such as "0". */
    misses: "data-misses",
} as const;

/** App shell, present on every app screen. */
export const SHELL = {
    root: "app-shell",
    skipLink: "shell-skip-link",
    topbar: "shell-topbar",
    brand: "shell-brand",
    location: "shell-location",
    nameBox: "shell-name-box",
    formulaText: "shell-formula-text",
    badgeCount: "shell-badge-count",
    planChip: "shell-plan-chip",
    accountButton: "shell-account-button",
    accountMenu: "shell-account-menu",
    menuProfile: "shell-menu-profile",
    menuBilling: "shell-menu-billing",
    menuSignOut: "shell-menu-sign-out",
    /** Icon rail; on a phone it sits at the bottom. */
    rail: "shell-rail",
    /** One per learner tab, with ATTR.screen. */
    railTab: "shell-rail-tab",
    /** The current screen's container, with ATTR.screen. */
    screen: "shell-screen",
    toast: "shell-toast",
    syncStatus: "shell-sync-status",
    trialBanner: "shell-trial-banner",
} as const;

/** Badge art wherever it appears, with ATTR.badge, ATTR.state and ATTR.size. */
export const BADGE = {
    art: "badge-art",
    /** Small exercise badges in a row, one per exercise, with ATTR.exercise and ATTR.state. */
    row: "badge-row",
    rowItem: "badge-row-item",
} as const;

export const LIBRARY = {
    root: "library",
    heading: "library-heading",
    summary: "library-summary",
    courses: "library-courses",
    /** With ATTR.course. */
    courseCard: "library-course-card",
    courseFree: "library-course-free",
    courseCount: "library-course-count",
    units: "library-units",
    /** Segments with ATTR.value: "all" | "started" | "new" | "complete". */
    filter: "library-filter",
    filterOption: "library-filter-option",
    /** With ATTR.unit and ATTR.state. */
    unitCard: "library-unit-card",
    unitCount: "library-unit-count",
    unitBadgeChip: "library-unit-badge-chip",
    unitsEmpty: "library-units-empty",
    continueCard: "library-continue",
    /** With ATTR.exercise. */
    continueItem: "library-continue-item",
    badgesCard: "library-badges-card",
    badgesCount: "library-badges-count",
    badgesLatest: "library-badges-latest",
} as const;

export const SEARCH = {
    input: "search-input",
    shortcutHint: "search-shortcut-hint",
    results: "search-results",
    summary: "search-summary",
    empty: "search-empty",
} as const;

/** Exercise table on the unit page and in search results. */
export const EXTABLE = {
    root: "exercise-table",
    /** With ATTR.exercise, ATTR.format and ATTR.state. */
    row: "exercise-row",
    title: "exercise-row-title",
    unit: "exercise-row-unit",
    format: "exercise-row-format",
    level: "exercise-row-level",
    time: "exercise-row-time",
    status: "exercise-row-status",
    /** Start, Continue or Do again. */
    action: "exercise-row-action",
    lock: "exercise-row-lock",
} as const;

export const COURSE = {
    root: "course",
    back: "course-back",
    heading: "course-heading",
    badge: "course-badge",
    status: "course-status",
    count: "course-count",
    bar: "course-bar",
    /** With ATTR.unit. */
    unit: "course-unit",
    unitCount: "course-unit-count",
    unitOpen: "course-unit-open",
} as const;

export const UNIT = {
    root: "unit",
    back: "unit-back",
    /** Links to the courses this unit sits in, with ATTR.course. */
    courseLink: "unit-course-link",
    heading: "unit-heading",
    position: "unit-position",
    blurb: "unit-blurb",
    sideCard: "unit-badge-card",
    sideCount: "unit-badge-count",
    sideStatus: "unit-badge-status",
    stillToDo: "unit-still-to-do",
    /** With ATTR.exercise. */
    stillToDoItem: "unit-still-to-do-item",
} as const;

/** Exercise player, layout B. Every format renders inside PLAYER.stage. */
export const PLAYER = {
    root: "player",
    /** The placeholder while an exercise loads, with aria-busy. */
    loading: "player-loading",
    close: "player-close",
    title: "player-title",
    where: "player-where",
    progress: "player-progress",
    /** One per step, with ATTR.step and ATTR.state. */
    progressStep: "player-progress-step",
    badgeChip: "player-badge-chip",
    clock: "player-clock",
    taskHead: "player-task-head",
    /** "Step n of N" in the exercise player. */
    stepLabel: "player-step-label",
    /** The step's kicker from its format, such as "Predict" or "Do it", in the format harness. */
    kicker: "player-kicker",
    stepTitle: "player-step-title",
    task: "player-task",
    stage: "player-stage",
    howTo: "player-how-to",
    keys: "player-keys",
    footer: "player-footer",
    /** With ATTR.state: "idle" | "live" | "ok" | "bad". */
    feedback: "player-feedback",
    hint: "player-hint",
    /** Check, Continue, Finish, Next exercise or Back to the unit. */
    primary: "player-primary",
    upgrade: "player-upgrade",
    readOnly: "player-read-only",
    desktopOnly: "player-desktop-only",
} as const;

export const STEPSTRIP = {
    root: "step-strip",
    toggle: "step-strip-toggle",
    /** With ATTR.step and ATTR.state. */
    item: "step-strip-item",
} as const;

export const DONE = {
    root: "done",
    badge: "done-badge",
    /** Each particle of the burst over the badge, on a fresh finish only. */
    burst: "done-burst",
    kicker: "done-kicker",
    title: "done-title",
    note: "done-note",
    time: "done-time",
    hints: "done-hints",
    unitProgress: "done-unit-progress",
    unitBadge: "done-unit-badge",
    /** With ATTR.course. */
    courseBadge: "done-course-badge",
    next: "done-next",
} as const;

export const BADGES = {
    root: "badges",
    tallyExercise: "badges-tally-exercise",
    tallyUnit: "badges-tally-unit",
    tallyCourse: "badges-tally-course",
    recent: "badges-recent",
    recentItem: "badges-recent-item",
    recentEmpty: "badges-recent-empty",
    courses: "badges-courses",
    /** With ATTR.course. */
    courseItem: "badges-course-item",
    units: "badges-units",
    /** With ATTR.unit. */
    unitItem: "badges-unit-item",
    /** Segments with ATTR.value: "all" | "earned" | "missing". */
    wallFilter: "badges-wall-filter",
    wallFilterOption: "badges-wall-filter-option",
    wall: "badges-wall",
    /** With ATTR.unit. */
    wallUnit: "badges-wall-unit",
    /** With ATTR.exercise and ATTR.state. */
    wallItem: "badges-wall-item",
} as const;

export const REFERENCE = {
    root: "reference",
    search: "reference-search",
    /** With ATTR.value. */
    category: "reference-category",
    list: "reference-list",
    /** With ATTR.fn; aria-selected marks the current one. */
    item: "reference-item",
    empty: "reference-empty",
    detail: "reference-detail",
    name: "reference-name",
    syntax: "reference-syntax",
    sheet: "reference-sheet",
    practise: "reference-practise",
    /** With ATTR.exercise. */
    practiseItem: "reference-practise-item",
} as const;

export const PROFILE = {
    root: "profile",
    name: "profile-name",
    handle: "profile-handle",
    countExercise: "profile-count-exercise",
    countUnit: "profile-count-unit",
    countCourse: "profile-count-course",
    pinned: "profile-pinned",
    pinnedItem: "profile-pinned-item",
    byUnit: "profile-by-unit",
    /** With ATTR.unit. */
    byUnitItem: "profile-by-unit-item",
    recent: "profile-recent",
    shareLink: "profile-share-link",
} as const;

export const SETTINGS = {
    root: "settings",
    name: "settings-name",
    /** Segments with ATTR.value: "mac" | "win". */
    keyboard: "settings-keyboard",
    keyboardOption: "settings-keyboard-option",
    weekly: "settings-weekly",
    publicProfile: "settings-public-profile",
    plan: "settings-plan",
    manageBilling: "settings-manage-billing",
    signOut: "settings-sign-out",
    deleteAccount: "settings-delete-account",
    deleteConfirm: "settings-delete-confirm",
} as const;

export const NOTFOUND = {
    root: "not-found",
    heading: "not-found-heading",
    home: "not-found-home",
} as const;

export const ERROR = {
    root: "error-screen",
    retry: "error-retry",
    home: "error-home",
} as const;

/** The spreadsheet component, in the app, the site's try-it and every format. */
export const GRID = {
    root: "grid",
    formulaBar: "grid-formula-bar",
    nameBox: "grid-name-box",
    formulaInput: "grid-formula-input",
    body: "grid-body",
    /** The scroll container round the body: the part of the sheet on screen. */
    viewport: "grid-viewport",
    /** Column header, with ATTR.value set to the letter. */
    colHeader: "grid-col-header",
    /** Row header, with ATTR.value set to the number. */
    rowHeader: "grid-row-header",
    /** Every cell, with ATTR.addr and, when marked, ATTR.state. */
    cell: "grid-cell",
    cursor: "grid-cursor",
    editor: "grid-editor",
    /** Coloured box round a reference while editing. */
    refBox: "grid-ref-box",
    status: "grid-status",
    /** "Ready", "Edit" or "Point". */
    mode: "grid-mode",
    aggregates: "grid-aggregates",
    /** Sheet tabs when a workbook has several sheets, with ATTR.value set to the sheet name. */
    sheetTab: "grid-sheet-tab",
    /** Polite live region that announces the active cell and its value. */
    announcer: "grid-announcer",
} as const;

/** Small ribbon used by the format and exam-task formats. */
export const RIBBON = {
    root: "ribbon",
    /** With ATTR.value set to the tab name. */
    tab: "ribbon-tab",
    selection: "ribbon-selection",
    /**
     * With ATTR.value: "bold" | "cur" | "pct" | "int" | "fmtcode" | "bb" | "fill" | "sum" | "table" | "freeze",
     * or a rule: "cf" (greater than), "cfless", "cfequal", "cftext", "cftop", "cfbottom",
     * "cfabove", "cfbelow", "cfdupes", "cfdate", "cfbar", "cfscale", "cficons", "cfclear", "cfnew".
     */
    action: "ribbon-action",
    /** The rule box the rule buttons read: a number, a reference such as =$H$1, text or a period. */
    threshold: "ribbon-threshold",
    /** The Table name box, shown while the selection is inside a table. */
    tableName: "ribbon-table-name",
} as const;

/** The New rule dialog the ribbon's New rule button opens, for a formula rule. */
export const CF_RULE = {
    root: "cf-rule",
    formula: "cf-rule-formula",
    ok: "cf-rule-ok",
} as const;

/** The Custom format dialog the ribbon's Custom format button opens. */
export const FORMAT_CODE = {
    root: "format-code",
    /** The Type box, which holds a number format code such as 0.0% or [h]:mm. */
    input: "format-code-input",
    ok: "format-code-ok",
} as const;

/** Format-specific regions inside PLAYER.stage. */
export const FMT = {
    concept: {
        root: "fmt-concept",
        example: "fmt-concept-example",
        /** The formula an interactive example shows. */
        formula: "fmt-concept-formula",
        /** The value it gives, with ATTR.state "ok" or "bad" where the example marks it. */
        value: "fmt-concept-value",
        /** The line that explains the current value. */
        note: "fmt-concept-note",
    },
    guided: { root: "fmt-guided", pointHint: "fmt-guided-point-hint" },
    predict: {
        root: "fmt-predict",
        question: "fmt-predict-question",
        /** With ATTR.option and ATTR.state ("on", "right", "wrong"). */
        option: "fmt-predict-option",
        input: "fmt-predict-input",
    },
    explore: {
        root: "fmt-explore",
        slider: "fmt-explore-slider",
        value: "fmt-explore-value",
        bars: "fmt-explore-bars",
        question: "fmt-explore-question",
        option: "fmt-explore-option",
    },
    fix: {
        root: "fmt-fix",
        issues: "fmt-fix-issues",
        /** With ATTR.step set to the issue index and ATTR.state ("done" | "todo"). */
        issue: "fmt-fix-issue",
        count: "fmt-fix-count",
    },
    challenge: {
        root: "fmt-challenge",
        rules: "fmt-challenge-rules",
        solutions: "fmt-challenge-solutions",
    },
    assemble: {
        root: "fmt-assemble",
        slots: "fmt-assemble-slots",
        placed: "fmt-assemble-placed",
        bank: "fmt-assemble-bank",
        /** With ATTR.value set to the token text. */
        token: "fmt-assemble-token",
        preview: "fmt-assemble-preview",
    },
    choice: {
        root: "fmt-choice",
        question: "fmt-choice-question",
        /** With ATTR.option and ATTR.state. */
        card: "fmt-choice-card",
        why: "fmt-choice-why",
    },
    format: {
        root: "fmt-format",
        target: "fmt-format-target",
        yours: "fmt-format-yours",
        showDiff: "fmt-format-show-diff",
        diff: "fmt-format-diff",
    },
    clean: {
        root: "fmt-clean",
        flashFillBar: "fmt-clean-flash-fill",
        accept: "fmt-clean-accept",
    },
    chart: {
        root: "fmt-chart",
        /** Chart picker, with ATTR.value: "column" | "line" | "pie" | "scatter" | "bar". */
        pick: "fmt-chart-pick",
        typeButton: "fmt-chart-type",
        range: "fmt-chart-range",
        preview: "fmt-chart-preview",
    },
    pivot: {
        root: "fmt-pivot",
        fields: "fmt-pivot-fields",
        /** With ATTR.field. */
        field: "fmt-pivot-field",
        fieldCheck: "fmt-pivot-field-check",
        /** With ATTR.zone: "filter" | "cols" | "rows" | "vals". */
        zone: "fmt-pivot-zone",
        table: "fmt-pivot-table",
        quarterFilter: "fmt-pivot-quarter-filter",
        /** With ATTR.value. */
        answer: "fmt-pivot-answer",
    },
    drill: {
        root: "fmt-drill",
        progress: "fmt-drill-progress",
        count: "fmt-drill-count",
        card: "fmt-drill-card",
        keys: "fmt-drill-keys",
        last: "fmt-drill-last",
        /** With ATTR.shortcut and ATTR.state. */
        queueItem: "fmt-drill-queue-item",
        stats: "fmt-drill-stats",
    },
    run: {
        root: "fmt-run",
        question: "fmt-run-question",
        timer: "fmt-run-timer",
        mouseFree: "fmt-run-mouse-free",
        /** With ATTR.step and ATTR.state. */
        split: "fmt-run-split",
        best: "fmt-run-best",
    },
    case: {
        root: "fmt-case",
        intro: "fmt-case-intro",
        rules: "fmt-case-rules",
        mix: "fmt-case-mix",
    },
    examTask: {
        root: "fmt-exam-task",
        objective: "fmt-exam-task-objective",
        chart: "fmt-exam-task-chart",
    },
} as const;

/** The full-screen auth pages: sign in, create account, the emailed code, password reset. */
export const AUTH = {
    /** The page, with ATTR.screen: sign-in, sign-up, verify, forgot, reset or google. */
    root: "auth-page",
    /** The green band: the whole left half on a computer, a short header on a phone. */
    band: "auth-band",
    /** The band's live sheet (aria-hidden), and the cell, merged cell or range it shows. */
    bandSheet: "auth-band-sheet",
    bandSheetLabel: "auth-band-sheet-label",
    /** The product line and the line under it, each in a merged cell on the band. */
    bandLine: "auth-band-line",
    bandSub: "auth-band-sub",
    /** Cmd+Shift+D: the accounts from VITE_DEMO_ACCOUNTS, each filling the sign-in form. */
    accountPicker: "auth-account-picker",
    accountPickerItem: "auth-account-picker-item",
    /** The logo, which goes to the marketing site. */
    brand: "auth-brand",
    backToSite: "auth-back-to-site",
    form: "auth-form",
    google: "auth-google",
    name: "auth-name",
    email: "auth-email",
    password: "auth-password",
    showPassword: "auth-show-password",
    code: "auth-code",
    submit: "auth-submit",
    /** The message under one field, with ATTR.field: "name" | "email" | "password" | "code". */
    fieldError: "auth-field-error",
    /** A message about the whole form, such as a password that didn't match. */
    error: "auth-error",
    /** What happened last, such as "We sent a code to ...". */
    note: "auth-note",
    toSignUp: "auth-to-sign-up",
    toSignIn: "auth-to-sign-in",
    forgot: "auth-forgot",
    resend: "auth-resend",
    /** Shown while the gate asks who is signed in. */
    gateWait: "auth-gate-wait",
    /**
     * The sign-in prompt over the page when a session ends while the app is open, with
     * data-reason "expired" | "signed-out". Holds its own AUTH.form, email, password and submit.
     */
    lapse: "auth-lapse",
    /** In the lapse prompt: leaves for the sign-in page, for Google or a password reset. */
    otherWays: "auth-other-ways",
} as const;

/** Account pieces outside the auth pages. */
export const ACCOUNT = {
    publicProfile: "account-public-profile",
} as const;

/** Plan gates, trial and billing in the app. */
export const BILLING = {
    /** Lock on a Pro exercise or unit, with ATTR.exercise or ATTR.unit. */
    lock: "billing-lock",
    upgradeDialog: "billing-upgrade-dialog",
    /** With ATTR.value: "monthly" | "yearly". */
    interval: "billing-interval",
    startTrial: "billing-start-trial",
    checkout: "billing-checkout",
    portal: "billing-portal",
    status: "billing-status",
    trialDaysLeft: "billing-trial-days-left",
    success: "billing-success",
    cancelled: "billing-cancelled",
} as const;

/** Dev and test harness pages in the web app. They are not built for production. */
export const HARNESS = {
    grid: "harness-grid",
    /** With ATTR.value set to the fixture name. */
    fixture: "harness-fixture",
    format: "harness-format",
    events: "harness-events",
} as const;

/** The marketing site. */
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

/** Later: the teacher side. */
export const TEACH = {
    classRoot: "teach-class",
    classTable: "teach-class-table",
    learnerRow: "teach-learner-row",
    learnerPanel: "teach-learner-panel",
    joinCode: "teach-join-code",
    setsRoot: "teach-sets",
    setName: "teach-set-name",
    setDue: "teach-set-due",
    setCreate: "teach-set-create",
    setShare: "teach-set-share",
    setItem: "teach-set-item",
    joinInput: "teach-join-input",
    suggested: "teach-suggested",
} as const;

export const TESTIDS = {
    SHELL,
    BADGE,
    LIBRARY,
    SEARCH,
    EXTABLE,
    COURSE,
    UNIT,
    PLAYER,
    STEPSTRIP,
    DONE,
    BADGES,
    REFERENCE,
    PROFILE,
    SETTINGS,
    NOTFOUND,
    ERROR,
    GRID,
    RIBBON,
    CF_RULE,
    FMT,
    ACCOUNT,
    BILLING,
    HARNESS,
    SITE,
    TEACH,
} as const;
