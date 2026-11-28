// Sign out and Delete account, for the Settings section of the profile when signed in. Deleting
// asks for a typed phrase first, then removes the account and its progress and signs out.
import { iconParts } from "@cellwise/brand";
import { useNavigate } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import { account } from "../state";
import { SETTINGS } from "../testids";
import { Svg } from "../ui/svg";
import { deleteAccount, signOut } from "./session";
import "./account.css";

const PHRASE = "delete my account";

export function AccountSettings() {
    const navigate = useNavigate();
    const [open, setOpen] = createSignal(false);
    const [typed, setTyped] = createSignal("");
    const [failed, setFailed] = createSignal(false);
    const [busy, setBusy] = createSignal(false);
    let trigger: HTMLButtonElement | undefined;
    let dialog: HTMLDialogElement | undefined;

    const show = () => {
        setTyped("");
        setFailed(false);
        setOpen(true);
        dialog?.showModal();
    };
    const close = () => {
        dialog?.close();
    };
    const onClose = () => {
        setOpen(false);
        trigger?.focus();
    };
    const confirm = async () => {
        setBusy(true);
        try {
            await deleteAccount();
            dialog?.close();
            navigate("/");
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };
    const out = () => {
        signOut()
            .then(() => {
                navigate("/");
            })
            .catch(() => undefined);
    };

    return (
        <Show when={account()}>
            <div class="acct-settings">
                <button type="button" class="acct-btn" data-testid={SETTINGS.signOut} onClick={out}>
                    <Svg parts={iconParts("arrow-left")} />
                    Sign out
                </button>
                <button
                    ref={(el) => (trigger = el)}
                    type="button"
                    class="acct-btn acct-danger"
                    data-testid={SETTINGS.deleteAccount}
                    onClick={show}
                >
                    Delete account
                </button>
            </div>
            <dialog
                ref={(el) => (dialog = el)}
                class="acct-dialog"
                aria-labelledby="acct-delete-title"
                onClose={onClose}
            >
                <Show when={open()}>
                    <h2 id="acct-delete-title">Delete your account?</h2>
                    <p>
                        This removes your account, your progress and your badges for good. It can't
                        be undone.
                    </p>
                    <label class="acct-field">
                        <span>
                            Type <code>{PHRASE}</code> to confirm
                        </span>
                        <input
                            class="acct-input"
                            data-testid={SETTINGS.deleteConfirm}
                            autocomplete="off"
                            value={typed()}
                            onInput={(e) => setTyped(e.currentTarget.value)}
                        />
                    </label>
                    <Show when={failed()}>
                        <p class="acct-error" role="alert">
                            The account couldn't be deleted. Try again.
                        </p>
                    </Show>
                    <div class="acct-dialog-actions">
                        <button type="button" class="acct-btn" onClick={close}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            class="acct-btn acct-danger-solid"
                            disabled={typed().trim().toLowerCase() !== PHRASE || busy()}
                            onClick={() => {
                                confirm().catch(() => undefined);
                            }}
                        >
                            Delete account
                        </button>
                    </div>
                </Show>
            </dialog>
        </Show>
    );
}
