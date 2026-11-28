// Leaving the account from settings: signing out, or deleting the account. Both end in the same
// signed-out state, with this browser's own progress and settings back in place.
import type { User } from "@cellwise/contract";
import { api, request } from "../lib/api";
import { localSync } from "../lib/sync";
import { reloadLocalSettings, setAccount, useSync } from "../state";

function backToLocal(): void {
    useSync(localSync);
    setAccount(null);
    reloadLocalSettings();
}

/** Ends the session. The app shows signed out even if the call fails. */
export async function signOut(): Promise<void> {
    await request("/auth/sign-out", { method: "POST" }).catch(() => undefined);
    backToLocal();
}

/** Deletes the account and its progress, then shows signed out. Throws if the API refuses. */
export async function deleteAccount(): Promise<void> {
    await api.me.remove();
    backToLocal();
}

/** Turns the public profile on with a handle, or off with null, and keeps the new account. */
export async function setHandle(handle: string | null): Promise<User> {
    const user = await api.me.update({ handle });
    setAccount(user);
    return user;
}
