import type { IconName } from "@cellwise/brand";

export type ScreenId =
    | "library"
    | "course"
    | "unit"
    | "exercise"
    | "badges"
    | "reference"
    | "profile"
    | "sign-in"
    | "billing"
    | "public-profile"
    | "not-found";

export interface ScreenDef {
    readonly id: ScreenId;
    readonly label: string;
    /** The name box text when it isn't the label as a cell address. */
    readonly nameBox?: string;
    /** Shown after the name box, as if the screen were a formula. */
    readonly formula: string;
    /** The rail tab that stays highlighted on this screen. */
    readonly tab?: TabId;
    /** Focus mode: the rail is hidden so the sheet gets the room. */
    readonly focus?: boolean;
}

export type TabId = "library" | "badges" | "reference";

export interface Tab {
    readonly id: TabId;
    readonly label: string;
    readonly icon: IconName;
    readonly href: string;
}

export const TABS: readonly Tab[] = [
    { id: "library", label: "Library", icon: "library", href: "/" },
    { id: "badges", label: "Badges", icon: "award", href: "/badges" },
    { id: "reference", label: "Reference", icon: "book-marked", href: "/reference" },
];

export const SCREENS: Record<ScreenId, ScreenDef> = {
    library: { id: "library", label: "Library", formula: "=COUNTA(exercises)", tab: "library" },
    course: { id: "course", label: "Course", formula: "=COUNTA(units)", tab: "library" },
    unit: { id: "unit", label: "Unit", formula: "=COUNTA(exercises)", tab: "library" },
    exercise: {
        id: "exercise",
        label: "Exercise",
        formula: "=CHECK(result)",
        tab: "library",
        focus: true,
    },
    badges: { id: "badges", label: "Badges", formula: '=COUNTIF(badges, "earned")', tab: "badges" },
    reference: { id: "reference", label: "Reference", formula: "=FUNCTIONS()", tab: "reference" },
    profile: { id: "profile", label: "Profile", formula: "=PROFILE()", tab: "badges" },
    "sign-in": { id: "sign-in", label: "Sign in", formula: "=SIGNIN()" },
    billing: { id: "billing", label: "Billing", formula: "=PLAN()" },
    "public-profile": { id: "public-profile", label: "Profile", formula: "=PROFILE()" },
    "not-found": { id: "not-found", label: "Not found", nameBox: "#REF!", formula: "=#REF!" },
};

/** The name box text, such as "Library!A1". */
export const nameBox = (screen: ScreenDef): string =>
    screen.nameBox ?? `${screen.label.replace(/[^A-Za-z]/g, "")}!A1`;

/** Lower-cases slugs and drops a trailing slash, so every screen has one address. */
export function canonicalPath(path: string): string {
    const trimmed = path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;
    return /^\/(course|unit|exercise)\//i.test(trimmed) ? trimmed.toLowerCase() : trimmed;
}
