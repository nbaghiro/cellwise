import { WEB_URL } from "astro:env/server";

const app = (path: string): string => new URL(path, WEB_URL).href;

/** Pages in the learner app that the site links to. */
export const APP = {
    library: app("/"),
    signIn: app("/sign-in"),
    /** Starts the trial, or Checkout for an interval, signing in first when needed. */
    trial: app("/billing?start=trial"),
    checkout: (interval: "monthly" | "yearly") =>
        app(`/billing?start=checkout&interval=${interval}`),
    badges: app("/badges"),
    reference: app("/reference"),
    course: (id: string) => app(`/course/${id}`),
    unit: (slug: string) => app(`/unit/${slug}`),
    /** Exercise ids are "unit/exercise". */
    exercise: (id: string) => app(`/exercise/${id}`),
};

/** Sections of the home page, linked from the nav and footer on every page. */
export const HOME = {
    features: "/#features",
    try: "/#try",
    units: "/#units",
    pricing: "/#pricing",
    faq: "/#faq",
};

// The launch courses, from the catalogue in content.ts.
export { COURSES } from "./content";
