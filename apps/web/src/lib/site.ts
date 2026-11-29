// Links from the app to the marketing site. VITE_CELLWISE_SITE_URL sets its origin per build.
const SITE_ORIGIN: string =
    (import.meta.env["VITE_CELLWISE_SITE_URL"] as string | undefined) ?? "http://127.0.0.1:8144";

export const siteUrl = (path: string): string => new URL(path, SITE_ORIGIN).href;

/** The site's home page, where the logo on the auth pages and sign-out go. */
export const SITE_ORIGIN_URL = siteUrl("/");

export const SITE_LINKS = {
    home: SITE_ORIGIN_URL,
    pricing: siteUrl("/pricing"),
    privacy: siteUrl("/privacy"),
    terms: siteUrl("/terms"),
} as const;

/**
 * The site page that led here, when the referrer is on the site, or the site's home page. The site
 * sends its full address on links into the app, so this can be /pricing rather than the origin.
 */
export function sitePageOrHome(referrer: string): string {
    try {
        const from = new URL(referrer);
        return from.origin === new URL(SITE_ORIGIN).origin ? from.href : SITE_LINKS.home;
    } catch {
        return SITE_LINKS.home;
    }
}
