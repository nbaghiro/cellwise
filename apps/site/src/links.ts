import { WEB_URL } from "astro:env/server";

const app = (path: string): string => new URL(path, WEB_URL).href;

/** Sign-up, then on to `path` in the app once the account exists. */
const signUpThen = (path: string): string => app(`/sign-up?return=${encodeURIComponent(path)}`);

/**
 * Pages in the learner app that the site links to. The app needs an account, so a signed-out
 * visitor reaches any of them through sign-in; the start buttons go to sign-up instead.
 */
export const APP = {
    library: app("/"),
    signIn: app("/sign-in"),
    signUp: app("/sign-up"),
    /** Sign-up, then the trial starts on the billing page. */
    trial: signUpThen("/billing?start=trial"),
    /** Sign-up, then Checkout for the interval. */
    checkout: (interval: "monthly" | "yearly") =>
        signUpThen(`/billing?start=checkout&interval=${interval}`),
    /** Sign-up, then the exercise the try-it is taken from. */
    keepGoing: (id: string) => signUpThen(`/exercise/${id}`),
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
