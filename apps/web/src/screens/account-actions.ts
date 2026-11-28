// Leaving the account from settings goes through the account session, so the sync, outbox and
// notice end in one place. Setting the handle lives here.
import type { User } from "@cellwise/contract";
import { api } from "../lib/api";
import { setAccount } from "../state";

export { deleteAccount, signOut } from "../account/session";

/** Turns the public profile on with a handle, or off with null, and keeps the new account. */
export async function setHandle(handle: string | null): Promise<User> {
    const user = await api.me.update({ handle });
    setAccount(user);
    return user;
}
