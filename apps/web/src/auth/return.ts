// Where the auth pages send people afterwards. The return path comes from the URL, so it's only
// followed when it's a path inside the app that isn't another auth page; anything else goes to the
// library.

/** The auth pages, which sit outside the app's shell and its sign-in gate. */
export const AUTH_PATHS = {
    signIn: "/sign-in",
    signUp: "/sign-up",
    forgot: "/forgot-password",
    google: "/auth/google",
} as const;

const isAuthPath = (path: string) =>
    Object.values(AUTH_PATHS).some((p) => path === p || path.startsWith(`${p}/`));

/** The path to go to after signing in, or null when the value isn't a safe in-app path. */
export function safeReturn(value: string | null | undefined): string | null {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\"))
        return null;
    let url: URL;
    try {
        url = new URL(value, location.origin);
    } catch {
        return null;
    }
    if (url.origin !== location.origin || isAuthPath(url.pathname)) return null;
    return url.pathname + url.search + url.hash;
}

/** Where a finished sign-in or sign-up goes: the safe return path, or the library. */
export const afterAuth = (value: string | null | undefined): string => safeReturn(value) ?? "/";

/** An auth page's address, carrying the return path when there is one worth keeping. */
export function authHref(page: string, returnTo: string | null | undefined): string {
    const back = safeReturn(returnTo);
    return back && back !== "/" ? `${page}?return=${encodeURIComponent(back)}` : page;
}
