// The auth routes the sign-in screen calls. Successful sign-ins set the session cookie and answer
// with the account and whether it was just made.
import { User } from "@cellwise/contract";
import { request } from "../lib/api";

export const PASSWORD_MIN = 8;

export interface Signed {
    readonly user: User;
    readonly created: boolean;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

const SignedSchema = {
    parse(value: unknown): Signed {
        if (!isObject(value) || typeof value["created"] !== "boolean")
            throw new TypeError("Expected { user, created }");
        return { user: User.parse(value["user"]), created: value["created"] };
    },
};

const NextSchema = {
    parse(value: unknown): "code" | "sign-in" {
        const next = isObject(value) ? value["next"] : null;
        if (next !== "code" && next !== "sign-in") throw new TypeError("Expected { next }");
        return next;
    },
};

export interface SessionState {
    readonly user: User | null;
    /** A session cookie came that no longer signs anyone in. */
    readonly expired: boolean;
}

const SessionSchema = {
    parse(value: unknown): SessionState {
        if (!isObject(value)) throw new TypeError("Expected { user, expired }");
        const user = value["user"] === null ? null : User.parse(value["user"]);
        return { user, expired: value["expired"] === true };
    },
};

export interface PublicProfile {
    readonly name: string;
    readonly handle: string;
    readonly exercises: readonly { readonly id: string; readonly earnedAt: string }[];
}

const ProfileSchema = {
    parse(value: unknown): PublicProfile {
        if (!isObject(value) || !isObject(value["badges"]))
            throw new TypeError("Expected a profile");
        const { name, handle } = value;
        const list = value["badges"]["exercises"];
        if (typeof name !== "string" || typeof handle !== "string" || !Array.isArray(list))
            throw new TypeError("Expected a profile");
        const exercises = list.flatMap((b: unknown) =>
            isObject(b) && typeof b["id"] === "string" && typeof b["earnedAt"] === "string"
                ? [{ id: b["id"], earnedAt: b["earnedAt"] }]
                : [],
        );
        return { name, handle, exercises };
    },
};

export const authApi = {
    session: () => request("/auth/session", { schema: SessionSchema }),
    signUp: (body: { name: string; email: string; password: string }) =>
        request("/auth/sign-up", { method: "POST", body, schema: NextSchema }),
    verify: (email: string, code: string) =>
        request("/auth/verify", { method: "POST", body: { email, code }, schema: SignedSchema }),
    signIn: (email: string, password: string) =>
        request("/auth/sign-in", {
            method: "POST",
            body: { email, password },
            schema: SignedSchema,
        }),
    requestReset: (email: string) =>
        request("/auth/reset", { method: "POST", body: { email }, schema: NextSchema }),
    confirmReset: (email: string, code: string, password: string) =>
        request("/auth/reset", {
            method: "POST",
            body: { email, code, password },
            schema: SignedSchema,
        }),
    signOut: () => request("/auth/sign-out", { method: "POST" }),
    profile: (handle: string) =>
        request(`/profiles/${encodeURIComponent(handle)}`, { schema: ProfileSchema }),
};

/** Where Continue with Google starts; the API brings the browser back to `returnTo`. */
export const googleUrl = (returnTo: string) =>
    `/api/v1/auth/google?return=${encodeURIComponent(returnTo)}`;
