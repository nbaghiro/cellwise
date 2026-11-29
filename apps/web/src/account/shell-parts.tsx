// The account's pieces of the shell: the avatar, the menu's header and its Sign out item, and the
// sync status. AccountWatch asks the API who is signed in on load and on every screen change.
import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import { useLocation } from "@solidjs/router";
import { createEffect, on, Show } from "solid-js";
import { SITE_ORIGIN_URL } from "../lib/site";
import type { SyncStatus } from "../lib/sync";
import { account, initials } from "../state";
import { SHELL } from "../testids";
import { Svg } from "../ui/svg";
import { checkSession, signOut, syncStatus } from "./session";
import "./account.css";

const ignore = () => undefined;

/** Checks the session when the app loads and again on every move to another page. */
export function AccountWatch() {
    const location = useLocation();
    createEffect(
        on(
            () => location.pathname,
            () => {
                checkSession().catch(ignore);
            },
        ),
    );
    return null;
}

/** The avatar in the account button: the account's initials. */
export function AccountAvatar() {
    return (
        <span class="avatar" data-state={account() ? "signed-in" : "signed-out"}>
            <Show when={account()} fallback={<Svg parts={iconParts("user")} />}>
                <span class="initials">{initials()}</span>
            </Show>
        </span>
    );
}

/** The first thing in the menu: who is signed in. Not a menu item. */
export function AccountMenuHeader() {
    return (
        <Show when={account()}>
            {(user) => (
                <div class="menu-h acct-menu-h">
                    <span class="acct-name">{user().name}</span>
                    <span class="acct-email">{user().email}</span>
                </div>
            )}
        </Show>
    );
}

/** Signs out and leaves for the marketing site. */
export function signOutToSite(): void {
    signOut()
        .catch(ignore)
        .finally(() => {
            location.assign(SITE_ORIGIN_URL);
        });
}

/** Sign out, which ends the session and goes to the marketing site. */
export function AccountMenuItems(props: { close: () => void }) {
    return (
        <Show when={account()}>
            <div class="menu-sep" role="separator" />
            <button
                type="button"
                class="menu-i"
                role="menuitem"
                tabIndex={-1}
                data-testid={SHELL.menuSignOut}
                onClick={() => {
                    props.close();
                    signOutToSite();
                }}
            >
                <Svg parts={iconParts("arrow-left")} />
                <span>Sign out</span>
            </button>
        </Show>
    );
}

const STATUS: Record<Exclude<SyncStatus, "off">, { text: string; icon: IconName }> = {
    saving: { text: "Saving…", icon: "history" },
    saved: { text: "Saved", icon: "check" },
    pending: { text: "Saved here. Sync will retry.", icon: "refresh-cw" },
};

/** Whether the account's progress has reached the server. */
export function SyncStatusLine() {
    const shown = () => {
        const status = syncStatus();
        return status !== "off" && account() ? { status, ...STATUS[status] } : null;
    };
    return (
        <Show when={shown()}>
            {(s) => (
                <span
                    class="acct-sync"
                    data-testid={SHELL.syncStatus}
                    data-state={s().status}
                    role="status"
                >
                    <Svg parts={iconParts(s().icon)} />
                    <span>{s().text}</span>
                </span>
            )}
        </Show>
    );
}
