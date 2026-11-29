// Security headers on every API response. The web app and the site are static sites, and their
// headers are set by Render from render.yaml, which their preview servers read too.
import type { MiddlewareHandler } from "hono";

/** Two years, the length the HSTS preload list asks for. */
const HSTS = "max-age=63072000; includeSubDomains";

/** The API only answers JSON and redirects, so nothing it sends may load or run anything. */
const API_CSP = "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const PERMISSIONS = [
    "accelerometer=()",
    "browsing-topics=()",
    "camera=()",
    "geolocation=()",
    "gyroscope=()",
    "magnetometer=()",
    "microphone=()",
    "payment=()",
    "usb=()",
].join(", ");

export const API_HEADERS: Readonly<Record<string, string>> = {
    "Strict-Transport-Security": HSTS,
    "Content-Security-Policy": API_CSP,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": PERMISSIONS,
    "Cross-Origin-Resource-Policy": "same-site",
};

/**
 * Sets the API's headers after each route. With stand-ins on, the pages that stand in for Google's
 * consent screen and Stripe's Checkout are HTML with inline styles and forms, so they keep the
 * rest of the headers but not the policy.
 */
export function securityHeaders(standIns: boolean): MiddlewareHandler {
    return async (c, next) => {
        await next();
        const html = c.res.headers.get("Content-Type")?.startsWith("text/html") ?? false;
        for (const [name, value] of Object.entries(API_HEADERS)) {
            if (name === "Content-Security-Policy" && standIns && html) continue;
            c.header(name, value);
        }
        c.res.headers.delete("X-Powered-By");
    };
}
