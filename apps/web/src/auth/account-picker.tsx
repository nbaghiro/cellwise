// The list of accounts a build was given in VITE_DEMO_ACCOUNTS, opened with Cmd+Shift+D on the
// auth pages. Choosing one only fills the sign-in form; signing in is the usual press of Sign in.
import accounts from "virtual:cellwise-accounts";
import { For, onMount } from "solid-js";
import { AUTH } from "../testids";
import type { PickedAccount } from "./frame";

export default function AccountPicker(props: {
    onPick: (account: PickedAccount) => void;
    onClose: () => void;
}) {
    let dialog: HTMLDialogElement | undefined;
    const close = () => {
        dialog?.close();
    };
    onMount(() => {
        dialog?.showModal();
        dialog?.querySelector<HTMLButtonElement>("[data-pick]")?.focus();
    });

    return (
        <dialog
            class="au-picker"
            data-testid={AUTH.accountPicker}
            aria-labelledby="au-picker-title"
            ref={(el) => (dialog = el)}
            onClose={() => {
                props.onClose();
            }}
            onClick={(event) => {
                // A press on the backdrop, outside the box, closes it.
                if (!dialog || event.target !== dialog) return;
                const r = dialog.getBoundingClientRect();
                const outside =
                    event.clientX < r.left ||
                    event.clientX > r.right ||
                    event.clientY < r.top ||
                    event.clientY > r.bottom;
                if (outside) close();
            }}
        >
            <h2 id="au-picker-title">Accounts to sign in with</h2>
            <p class="au-hint">Choosing one fills in the form. Press Sign in when you're ready.</p>
            <ul class="au-picker-list">
                <For each={accounts}>
                    {(account) => (
                        <li>
                            <button
                                type="button"
                                class="au-picker-item"
                                data-testid={AUTH.accountPickerItem}
                                data-pick
                                onClick={() => {
                                    close();
                                    props.onPick({
                                        email: account.email,
                                        password: account.password,
                                    });
                                }}
                            >
                                <span class="au-picker-label">{account.label}</span>
                                <span class="au-picker-email">{account.email}</span>
                            </button>
                        </li>
                    )}
                </For>
            </ul>
            <div class="au-picker-foot">
                <button type="button" class="au-link au-small" onClick={close}>
                    Close
                </button>
            </div>
        </dialog>
    );
}
