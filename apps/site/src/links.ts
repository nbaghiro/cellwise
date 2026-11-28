import { WEB_URL } from "astro:env/server";

const app = (path: string): string => new URL(path, WEB_URL).href;

/** Pages in the learner app that the site links to. */
export const APP = {
    library: app("/"),
    signIn: app("/sign-in"),
    badges: app("/badges"),
    reference: app("/reference"),
    course: (id: string) => app(`/course/${id}`),
};

/** Sections of the home page, linked from the nav and footer on every page. */
export const HOME = {
    features: "/#features",
    try: "/#try",
    units: "/#units",
    pricing: "/#pricing",
    faq: "/#faq",
};

// The launch courses, as the approved page lists them. They move to @cellwise/content with the catalog.
export const COURSES = [
    { id: "starter", name: "Excel starter" },
    { id: "core", name: "Excel foundations" },
    { id: "data", name: "Data analysis" },
    { id: "finance", name: "Financial modelling" },
    { id: "cert", name: "MO-200 practice" },
    { id: "keys", name: "Keyboard only" },
];
