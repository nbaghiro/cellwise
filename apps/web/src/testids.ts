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
    toast: "shell-toast",
} as const;

export const NOTFOUND = {
    root: "not-found",
    heading: "not-found-heading",
    home: "not-found-home",
} as const;

/** Exercise player, layout B. Every format renders inside PLAYER.stage. */
export const PLAYER = {
    root: "player",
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
    /** With ATTR.value: "bold" | "cur" | "pct" | "int" | "bb" | "fill" | "sum" | "table" | "freeze" | "cf". */
    action: "ribbon-action",
    threshold: "ribbon-threshold",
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
    value: "data-value",
    unit: "data-unit",
    exercise: "data-exercise",
    course: "data-course",
    badge: "data-badge",
    size: "data-size",
    state: "data-state",
} as const;

/** Badge art wherever it appears, with ATTR.badge, ATTR.state and ATTR.size. */
export const BADGE = {
    art: "badge-art",
    /** Small exercise badges in a row, one per exercise, with ATTR.exercise and ATTR.state. */
    row: "badge-row",
    rowItem: "badge-row-item",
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

export const ACCOUNT = {
    publicProfile: "account-public-profile",
} as const;
