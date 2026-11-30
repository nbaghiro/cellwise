// Every product surface the suite covers, with the milestone that builds it. A test calls
// pending(id) and stays fixme until its surface is marked live here. .docs/e2e-surfaces.md holds
// the journeys for each id. Specs name surface ids only; the milestone column is read by
// CELLWISE_E2E_FORCE and the docs, never by a spec.

export type Milestone = "M1" | "M2" | "M3" | "M4" | "M5" | "M6" | "M7" | "M8" | "Later";

export type Area =
    | "app"
    | "format"
    | "grid"
    | "account"
    | "billing"
    | "site"
    | "api"
    | "content"
    | "a11y"
    | "visual"
    | "perf"
    | "obs"
    | "cross"
    | "teach";

export interface Surface {
    readonly area: Area;
    readonly milestone: Milestone;
    readonly live: boolean;
    readonly title: string;
}

const s = (area: Area, milestone: Milestone, title: string, live = false): Surface => ({
    area,
    milestone,
    live,
    title,
});

export const SURFACES = {
    "APP-SHELL": s(
        "app",
        "M1",
        "Top bar, location box, badge count, account menu, icon rail",
        true,
    ),
    "APP-ROUTES": s(
        "app",
        "M1",
        "Client routes, deep links, history and the title per screen",
        true,
    ),
    "APP-LIBRARY": s(
        "app",
        "M4",
        "Library home: courses, all units, filter, continue, badges card",
        true,
    ),
    "APP-SEARCH": s("app", "M4", "Search across every exercise, with the / shortcut", true),
    "APP-COURSE": s("app", "M4", "Course page: units, badge rows, course badge progress", true),
    "APP-UNIT": s("app", "M4", "Unit page: exercise table, unit badge card, still to do", true),
    "APP-EXERCISE": s("app", "M4", "Exercise page, layout B: task above the sheet, footer", true),
    "APP-STEPSTRIP": s("app", "M4", "Collapsible step strip on exercises with several steps", true),
    "APP-HINTS": s("app", "M4", "Three-level hints and the hint count", true),
    "APP-DONE": s(
        "app",
        "M4",
        "Completion moment: postmark, stats, unit and course badges, next",
        true,
    ),
    "APP-BADGES": s(
        "app",
        "M4",
        "Badges page: tallies, recent, course, unit and exercise wall",
        true,
    ),
    "APP-POSTMARK": s("app", "M4", "Postmark badge art: earned and not yet, every size", true),
    "APP-REFERENCE": s(
        "app",
        "M4",
        "Function reference with a live sheet and linked exercises",
        true,
    ),
    "APP-PROFILE": s("app", "M4", "Profile: counts, pinned, by unit, recent badges", true),
    "APP-SETTINGS": s("app", "M4", "Settings: name, keyboard, public profile", true),
    "APP-KEYBOARD": s("app", "M4", "Mac or Windows keys in hints, drills and how-to panels", true),
    "APP-PROGRESS": s(
        "app",
        "M4",
        "Progress saved to the account, and what happens without browser storage",
        true,
    ),
    "APP-NOTFOUND": s("app", "M1", "Unknown routes, units and exercises inside the app", true),
    "APP-PHONE": s("app", "M1", "The app at phone width", true),
    "APP-LOADING": s("app", "M6", "Loading, slow and API-down states", true),

    "FMT-CONCEPT": s("format", "M3", "Concept card", true),
    "FMT-GUIDED": s("format", "M3", "Guided build in a live sheet", true),
    "FMT-PREDICT": s("format", "M3", "Predict the result, by option or typed number", true),
    "FMT-EXPLORE": s("format", "M3", "Explore with a slider, then answer", true),
    "FMT-FIX": s("format", "M3", "Fix the sheet: reported problems tick off", true),
    "FMT-CHALLENGE": s("format", "M3", "Formula challenge, re-run with changed inputs", true),
    "FMT-ASSEMBLE": s("format", "M3", "Assemble a formula from tokens", true),
    "FMT-CHOICE": s("format", "M3", "Choice between cards", true),
    "FMT-FORMAT": s("format", "M3", "Format to match a target sheet", true),
    "FMT-CLEAN": s("format", "M3", "Clean the data, with Flash Fill", true),
    "FMT-CHART": s("format", "M3", "Chart it: pick a chart, or select and insert one", true),
    "FMT-PIVOT": s("format", "M3", "Pivot it: build a PivotTable and read the answer", true),
    "FMT-DRILL": s("format", "M3", "Shortcut drill", true),
    "FMT-RUN": s("format", "M3", "Task run against the clock", true),
    "FMT-CASE": s("format", "M3", "Case: timed, multi-part problem at the end of a unit", true),
    "FMT-EXAMTASK": s("format", "M3", "Exam task with a small ribbon", true),
    "FMT-SHEETCHECKS": s(
        "format",
        "M3",
        "Checks on validation, sort and filter, names, protection, page setup",
    ),

    "GRID-RENDER": s("grid", "M2", "Headers, values, number formats, errors, locked cells", true),
    "GRID-SELECT": s("grid", "M2", "Click, shift-click, drag, header selection, status bar", true),
    "GRID-EDIT": s("grid", "M2", "Type to edit, F2 or Ctrl+U, commit and cancel", true),
    "GRID-KEYS": s("grid", "M2", "Excel navigation and command keys", true),
    "GRID-POINT": s(
        "grid",
        "M2",
        "Point mode: click or drag to insert references, F4 cycling",
        true,
    ),
    "GRID-FILL": s("grid", "M2", "Fill down, fill right and Ctrl+Enter into a selection", true),
    "GRID-FBAR": s("grid", "M2", "Formula bar and name box", true),
    "GRID-FIT": s("grid", "M2", "Sheet sizes itself to the free space", true),
    "GRID-SHEETS": s("grid", "M2", "Several sheets and cross-sheet references", true),
    "GRID-SPILL": s("grid", "M2", "Spilled arrays, #SPILL! and the A2# reference", true),
    "GRID-TABLES": s("grid", "M2", "Tables and structured references", true),
    "GRID-CONDFMT": s("grid", "M2", "Conditional formatting rules", true),
    "GRID-TOOLS": s(
        "grid",
        "M2",
        "Freeze panes, find and replace, data tools, sort and filter, notes, print preview",
    ),

    "ACCT-GATE": s(
        "account",
        "M6",
        "Every app page needs a session; returning after sign-in",
        true,
    ),
    "AUTH-PAGES": s("account", "M6", "Full-screen sign-in, sign-up and reset pages", true),
    "ACCT-SIGNIN": s("account", "M6", "Signing in with email and Google", true),
    "ACCT-EMAIL": s("account", "M6", "Email sign-up, verification, sign-in and reset", true),
    "ACCT-GOOGLE": s("account", "M6", "Google sign-in", true),
    "ACCT-SIGNOUT": s("account", "M6", "Sign out", true),
    "ACCT-SYNC": s("account", "M6", "Progress and badges sync across devices", true),
    "ACCT-SESSION": s("account", "M6", "Expired sessions and offline saves", true),
    "ACCT-PUBLIC": s("account", "M6", "Public profile link", true),
    "ACCT-DELETE": s("account", "M6", "Delete the account and its data", true),
    "AUTH-BAND": s("account", "M6", "The auth pages' band as a live sheet", true),
    "AUTH-PICKER": s("account", "M6", "Cmd+Shift+D accounts picker on the auth pages", true),
    "ACCT-STAGES": s("account", "M6", "Seeded accounts at each stage a learner can be at", true),
    "ACCT-WEEKLY": s("account", "Later", "The weekly badge email"),

    "BILL-CHECKOUT": s("billing", "M7", "Stripe Checkout for Pro, monthly or yearly", true),
    "BILL-PORTAL": s("billing", "M7", "Stripe customer portal", true),
    "BILL-WEBHOOK": s("billing", "M7", "Stripe webhooks update the plan", true),
    "BILL-TRIAL": s("billing", "M7", "14-day Pro trial", true),
    "BILL-GATE": s("billing", "M7", "Free tier limits in the app", true),
    "BILL-LAPSE": s("billing", "M7", "When Pro ends: badges kept, Pro exercises read-only", true),
    "BILL-TEAMS": s("billing", "Later", "Teams plan and seats"),

    "SITE-SKELETON": s("site", "M1", "Home page skeleton with the brand", true),
    "SITE-NAV": s("site", "M7", "Top navigation", true),
    "SITE-HERO": s("site", "M7", "Hero band: headline and line in merged cells", true),
    "SITE-HEROSHEET": s("site", "M7", "Hero sheet: hover cell, drag-select, merged cells", true),
    "SITE-PREVIEW": s("site", "M7", "App preview running the tour", true),
    "SITE-BENTO": s("site", "M7", "How it works bento", true),
    "SITE-TRY": s("site", "M7", "Playable try-it exercise", true),
    "SITE-UNITS": s("site", "M7", "Units list", true),
    "SITE-PRICING": s("site", "M7", "Plans on the home page", true),
    "SITE-FAQ": s("site", "M7", "Questions", true),
    "SITE-CLOSE": s("site", "M7", "Closing band", true),
    "SITE-FOOTER": s("site", "M7", "Footer links and notices", true),
    "SITE-PRICINGPAGE": s("site", "M7", "Pricing page with monthly and yearly billing", true),
    "SITE-UNITPAGE": s("site", "M7", "One page per unit for search", true),
    "SITE-LEGAL": s("site", "M7", "Privacy, terms and cookies", true),
    "SITE-SEO": s("site", "M7", "Titles, descriptions, canonical links, sitemap, robots", true),
    "SITE-OG": s("site", "M7", "Open Graph images", true),
    "SITE-404": s("site", "M7", "Site not-found page", true),
    "SITE-PHONE": s("site", "M7", "The site at phone width", true),

    "API-HEALTH": s("api", "M1", "Health check", true),
    "API-DB": s("api", "M6", "Database connection and its health", true),
    "API-CONTENT": s("api", "M6", "Catalogue and exercise delivery, gated by plan", true),
    "API-ME": s("api", "M6", "Current account and settings", true),
    "API-PROGRESS": s("api", "M6", "Opens, finishes and the merge", true),
    "API-BADGES": s("api", "M6", "Badges derived from completions", true),
    "API-BILLING": s("api", "M7", "Checkout, portal and webhook endpoints", true),
    "API-RATELIMIT": s("api", "M6", "Rate limits", true),
    "API-RECHECK": s("api", "M6", "Server re-check of a finished exercise, off by default", true),
    "API-ERRORS": s("api", "M6", "Error shapes: validation, not found, unauthorised", true),
    "API-SECURITY": s("api", "M6", "CORS, cookies and origin checks", true),

    "CONTENT-CATALOG": s(
        "content",
        "M5",
        "Launch catalogue: 15 units and the launch courses",
        true,
    ),
    "CONTENT-FORMULAS": s("content", "M3", "The Formulas model unit played through", true),
    "CONTENT-PLAYTHROUGH": s("content", "M5", "Every exercise played through in the browser", true),

    "A11Y-SHELL": s("a11y", "M1", "axe on the shell and the not-found screen", true),
    "A11Y-AXE": s("a11y", "M8", "axe on every page and state"),
    "A11Y-KEYBOARD": s("a11y", "M8", "Keyboard-only journeys"),
    "A11Y-GRID": s("a11y", "M8", "Screen-reader labels on the grid"),
    "A11Y-CONTRAST": s("a11y", "M8", "Contrast in the green theme"),
    "A11Y-MOTION": s("a11y", "M8", "Reduced motion"),
    "A11Y-ZOOM": s("a11y", "M8", "200% zoom and 320px reflow"),

    "VIS-APP": s("visual", "M4", "App screens against .scratchpad/app"),
    "VIS-FORMATS": s("visual", "M3", "Exercise formats against .scratchpad/simple"),
    "VIS-BADGES": s("visual", "M4", "Postmark art against .scratchpad/badges"),
    "VIS-SITE": s("visual", "M7", "Site against .scratchpad/site with the Green background"),

    "PERF-BUNDLE": s("perf", "M8", "App and site bundle budgets"),
    "PERF-SHEET": s("perf", "M8", "First sheet render"),
    "PERF-SITE": s("perf", "M8", "Site load budgets"),
    "PERF-API": s("perf", "M8", "API latency budgets"),

    "OBS-API": s("obs", "M6", "API error capture", true),
    "OBS-ERRORS": s("obs", "M8", "App error tracking and the error screens", true),
    "OBS-ANALYTICS": s("obs", "M8", "Product analytics events"),

    "X-REACHABLE": s("cross", "M1", "Site and app both answer", true),
    "X-HARNESS": s("cross", "M1", "Dev harness routes stay out of production builds", true),
    "X-SITE-TO-APP": s("cross", "M7", "Site links land on the right app or auth page", true),
    "X-TRY-TO-APP": s("cross", "M7", "Finishing the try-it exercise leads into the app", true),
    "X-PRICING-TO-CHECKOUT": s(
        "cross",
        "M7",
        "Pricing to sign-up to the trial or Checkout to Pro in the app",
        true,
    ),
    "X-APP-TO-SITE": s("cross", "M7", "App links to pricing and legal pages", true),
    "X-SMOKE": s("cross", "M8", "Post-deploy smoke run against staging or production"),

    "TEACH-CLASS": s("teach", "Later", "Class view of badges by unit"),
    "TEACH-SETS": s("teach", "Later", "Exercise sets with links and due dates"),
    "TEACH-JOIN": s("teach", "Later", "Joining a class with a code"),
    "TEACH-LEARNER": s("teach", "Later", "Suggested sets on the learner's library"),
} as const satisfies Record<string, Surface>;

export type SurfaceId = keyof typeof SURFACES;

export const MILESTONES: readonly Milestone[] = [
    "M1",
    "M2",
    "M3",
    "M4",
    "M5",
    "M6",
    "M7",
    "M8",
    "Later",
];

export const surfaceIds = Object.keys(SURFACES) as SurfaceId[];

export function surfacesIn(milestone: Milestone): SurfaceId[] {
    return surfaceIds.filter((id) => SURFACES[id].milestone === milestone);
}

export function isSurfaceId(value: string): value is SurfaceId {
    return Object.hasOwn(SURFACES, value);
}
