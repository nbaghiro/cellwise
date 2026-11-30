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
    planChip: "shell-plan-chip",
    accountButton: "shell-account-button",
    accountMenu: "shell-account-menu",
    menuProfile: "shell-menu-profile",
    menuBilling: "shell-menu-billing",
    menuSignOut: "shell-menu-sign-out",
    rail: "shell-rail",
    railTab: "shell-rail-tab",
    screen: "shell-screen",
    toast: "shell-toast",
    syncStatus: "shell-sync-status",
    trialBanner: "shell-trial-banner",
} as const;

export const NOTFOUND = {
    root: "not-found",
    heading: "not-found-heading",
    home: "not-found-home",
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
        formula: "fmt-concept-formula",
        value: "fmt-concept-value",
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

/** Data attributes beside a test id, from ATTR in the contract. */
export const ATTR = {
    unit: "data-unit",
    exercise: "data-exercise",
    course: "data-course",
    format: "data-format",
    fn: "data-fn",
    value: "data-value",
    badge: "data-badge",
    size: "data-size",
    state: "data-state",
    plan: "data-plan",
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
    publicProfile: "settings-public-profile",
    plan: "settings-plan",
    manageBilling: "settings-manage-billing",
    signOut: "settings-sign-out",
    deleteAccount: "settings-delete-account",
    deleteConfirm: "settings-delete-confirm",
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

/** Plan gates, trial and billing. */
export const BILLING = {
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

/** A screen whose data or code couldn't be loaded. */
export const ERROR = {
    root: "error-screen",
    retry: "error-retry",
    home: "error-home",
} as const;
