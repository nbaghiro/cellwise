// Paths the journeys visit. The web app, the site and the API serve these; changing one is a
// contract change, made here and in the app together.

export const APP_ROUTES = {
    library: "/",
    course: (id: string) => `/course/${id}`,
    unit: (slug: string) => `/unit/${slug}`,
    /** Exercise ids are "unit/exercise", so the path has two segments. */
    exercise: (id: string) => `/exercise/${id}`,
    badges: "/badges",
    reference: "/reference",
    referenceFn: (fn: string) => `/reference/${fn}`,
    profile: "/profile",
    signIn: "/sign-in",
    signUp: "/sign-up",
    forgot: "/forgot-password",
    googleReturn: "/auth/google",
    billing: "/billing",
    publicProfile: (handle: string) => `/u/${handle}`,
    /** Dev and test builds only. */
    harnessGrid: (fixture: string) => `/dev/grid?fixture=${fixture}`,
    harnessFormat: (format: string) => `/dev/formats/${format}`,
} as const;

export const SITE_ROUTES = {
    home: "/",
    pricing: "/pricing",
    unit: (slug: string) => `/units/${slug}`,
    privacy: "/privacy",
    terms: "/terms",
    cookies: "/cookies",
    sitemap: "/sitemap-index.xml",
    robots: "/robots.txt",
    og: (slug: string) => `/og/${slug}.png`,
} as const;

export const API_ROUTES = {
    health: "/health",
    catalog: "/api/v1/catalog",
    exercise: (id: string) => `/api/v1/exercises/${id}`,
    me: "/api/v1/me",
    progress: "/api/v1/progress",
    starts: "/api/v1/progress/starts",
    completions: "/api/v1/progress/completions",
    badges: "/api/v1/badges",
    profile: (handle: string) => `/api/v1/profiles/${handle}`,
    checkout: "/api/v1/billing/checkout",
    portal: "/api/v1/billing/portal",
    webhook: "/api/v1/billing/webhook",
} as const;
