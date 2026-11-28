// The account's pieces of the shell: the avatar, the menu's header and its Sign in or Sign out
// item, the sync status, and the one notice for the account (badges kept on sign-in, or a session
// that ended). AccountWatch asks the API who is signed in on load and on every screen change.
import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import { A, useLocation, useNavigate } from "@solidjs/router";
import { createEffect, on, onCleanup, Show } from "solid-js";
import type { SyncStatus } from "../lib/sync";
import { account, initials } from "../state";
import { ACCOUNT, SHELL } from "../testids";
import { Svg } from "../ui/svg";
import { checkSession, dismissNotice, notice, signOut, syncStatus } from "./session";
import "./account.css";

const ignore = () => undefined;

/** Checks the session when the app loads and again on every move to another screen. */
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

/** The avatar in the account button: initials signed in, the person icon signed out. */
export function AccountAvatar() {
    return (
        <span class="avatar" data-state={account() ? "signed-in" : "signed-out"}>
            <Show when={account()} fallback={<Svg parts={iconParts("user")} />}>
                <span class="initials">{initials()}</span>
            </Show>
        </span>
    );
}

/** The first thing in the menu when signed in: who is signed in. Not a menu item. */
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

/** The sign-in screen, coming back to `path` afterwards. */
export const signInHref = (path: string) =>
    path === "/" || path.startsWith("/sign-in")
        ? "/sign-in"
        : `/sign-in?return=${encodeURIComponent(path)}`;

/** Sign in when signed out, Sign out when signed in. */
export function AccountMenuItems(props: { close: () => void }) {
    const location = useLocation();
    const navigate = useNavigate();
    const out = () => {
        props.close();
        signOut()
            .then(() => {
                navigate("/");
            })
            .catch(ignore);
    };
    return (
        <>
            <div class="menu-sep" role="separator" />
            <Show
                when={account()}
                fallback={
                    <A
                        class="menu-i"
                        role="menuitem"
                        tabIndex={-1}
                        href={signInHref(location.pathname + location.search)}
                        data-testid={SHELL.menuSignIn}
                        onClick={() => {
                            props.close();
                        }}
                    >
                        <Svg parts={iconParts("arrow-right")} />
                        <span>Sign in</span>
                    </A>
                }
            >
                <button
                    type="button"
                    class="menu-i"
                    role="menuitem"
                    tabIndex={-1}
                    data-testid={SHELL.menuSignOut}
                    onClick={out}
                >
                    <Svg parts={iconParts("arrow-left")} />
                    <span>Sign out</span>
                </button>
            </Show>
        </>
    );
}

const STATUS: Record<Exclude<SyncStatus, "local">, { text: string; icon: IconName }> = {
    saving: { text: "Saving…", icon: "history" },
    saved: { text: "Saved", icon: "check" },
    pending: { text: "Saved here. Sync will retry.", icon: "refresh-cw" },
};

/** Whether the account's progress has reached the server. Hidden signed out. */
export function SyncStatusLine() {
    const shown = () => {
        const status = syncStatus();
        return status !== "local" && account() ? { status, ...STATUS[status] } : null;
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

const MERGED_FOR_MS = 15_000;

const badgesText = (n: number) => (n === 1 ? "1 badge" : `${String(n)} badges`);

/** The account's notice: badges kept on sign-in, or a prompt to sign in again. */
export function AccountNotice() {
    const location = useLocation();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const merged = () => {
        const n = notice();
        return n?.kind === "merged" ? n : null;
    };
    createEffect(() => {
        clearTimeout(timer);
        if (merged()) timer = setTimeout(dismissNotice, MERGED_FOR_MS);
    });
    onCleanup(() => {
        clearTimeout(timer);
    });
    return (
        <Show when={notice()}>
            <div class="acct-notice" data-testid={SHELL.toast} role="status">
                <Show
                    when={merged()}
                    fallback={
                        <span>
                            Your session ended. Sign in again to keep your progress in sync.{" "}
                            <A href={signInHref(location.pathname)} onClick={dismissNotice}>
                                Sign in
                            </A>
                        </span>
                    }
                >
                    {(m) => (
                        <span class="acct-merged" data-testid={ACCOUNT.mergeNotice}>
                            <Svg parts={iconParts("check")} />
                            {m().badges > 0
                                ? `Kept ${badgesText(m().badges)} from this browser.`
                                : "Kept your progress from this browser."}
                        </span>
                    )}
                </Show>
                <button
                    type="button"
                    class="acct-notice-x"
                    aria-label="Dismiss"
                    onClick={dismissNotice}
                >
                    <Svg parts={iconParts("x")} />
                </button>
            </div>
        </Show>
    );
}
