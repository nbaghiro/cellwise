import { Handle } from "@cellwise/contract";
import type { Os } from "@cellwise/exercises";
import { A, useNavigate } from "@solidjs/router";
import { createSignal, Match, Show, Switch } from "solid-js";
import type { JSX } from "solid-js";
import { api, isApiError } from "../lib/api";
import {
    account,
    keyboard,
    name,
    plan,
    setKeyboard,
    setName,
    signedIn,
    trialDaysLeft,
} from "../state";
import { SETTINGS } from "../testids";
import { toast } from "../ui/toast";
import { deleteAccount, setHandle, signOut } from "./account-actions";
import { fullDate } from "./me-dates";
import { Segments } from "./segments";

const KEYBOARDS: readonly { value: Os; label: string }[] = [
    { value: "mac", label: "Mac" },
    { value: "win", label: "Windows" },
];

const DELETE_PHRASE = "delete my account";

function Row(props: { label: string; help: string; helpId?: string; children: JSX.Element }) {
    return (
        <div class="me-row">
            <div>
                <b>{props.label}</b>
                <span class="muted small" id={props.helpId}>
                    {props.help}
                </span>
            </div>
            {props.children}
        </div>
    );
}

export function Settings() {
    return (
        <section class="me-settings" data-testid={SETTINGS.root}>
            <h2>Settings</h2>
            <div class="me-card">
                <NameRow />
                <Row label="Keyboard" help="Shortcuts and hints use this layout.">
                    <Segments
                        label="Keyboard"
                        testid={SETTINGS.keyboard}
                        optionTestid={SETTINGS.keyboardOption}
                        options={KEYBOARDS}
                        value={keyboard()}
                        onChange={setKeyboard}
                    />
                </Row>
                <PublicProfileRow />
                <Show when={signedIn()}>
                    <PlanRow />
                </Show>
                <AccountRow />
            </div>
        </section>
    );
}

function NameRow() {
    let field: HTMLInputElement | undefined;
    const commit = () => {
        if (!field) return;
        if (setName(field.value)) {
            field.value = name() ?? "";
            toast("Name saved.");
        } else {
            field.value = name() ?? "";
        }
    };
    return (
        <Row label="Name" help="Shown on your profile and to your teacher.">
            <input
                ref={(el) => (field = el)}
                class="me-input"
                data-testid={SETTINGS.name}
                aria-label="Name"
                autocomplete="name"
                maxLength={80}
                placeholder="Your name"
                value={name() ?? ""}
                onChange={commit}
            />
        </Row>
    );
}

function PublicProfileRow() {
    const [asking, setAsking] = createSignal(false);
    const [needsAccount, setNeedsAccount] = createSignal(false);
    const [error, setError] = createSignal<string | null>(null);
    const [busy, setBusy] = createSignal(false);
    const on = () => (account()?.handle ?? null) !== null;
    const help = () =>
        signedIn()
            ? "Anyone with the link can see your name and badges. Your answers stay private."
            : "Anyone with the link can see your name and badges. It needs an account, so sign in to turn it on.";

    const toggle = () => {
        setError(null);
        if (!signedIn()) {
            setNeedsAccount(true);
            return;
        }
        if (on()) {
            setBusy(true);
            setHandle(null)
                .then(() => {
                    toast("Saved.");
                })
                .catch(() => setError("That didn't save. Please try again."))
                .finally(() => setBusy(false));
            return;
        }
        setAsking(!asking());
    };

    let handleField: HTMLInputElement | undefined;
    const save = (event: SubmitEvent) => {
        event.preventDefault();
        const value = (handleField?.value ?? "").trim().toLowerCase();
        if (!Handle.safeParse(value).success) {
            setError(
                "Use 3 to 30 lower-case letters, numbers, hyphens or underscores, starting and ending with a letter or number.",
            );
            return;
        }
        setBusy(true);
        setError(null);
        setHandle(value)
            .then(() => {
                setAsking(false);
                toast("Saved.");
            })
            .catch((e: unknown) =>
                setError(
                    isApiError(e) && e.code === "conflict"
                        ? "That handle is taken. Please try another."
                        : "That didn't save. Please try again.",
                ),
            )
            .finally(() => setBusy(false));
    };

    return (
        <div class="me-rowgroup">
            <Row label="Public profile" help={help()} helpId="settings-public-help">
                <button
                    type="button"
                    class="me-switch"
                    classList={{ on: on() }}
                    role="switch"
                    aria-checked={on()}
                    aria-label="Public profile"
                    aria-describedby="settings-public-help"
                    data-testid={SETTINGS.publicProfile}
                    disabled={busy()}
                    onClick={toggle}
                >
                    <i />
                </button>
            </Row>
            <Show when={needsAccount() && !signedIn()}>
                <p class="me-note">
                    A public profile belongs to an account. <A href="/sign-in">Sign in</A> to choose
                    a handle and share your badges.
                </p>
            </Show>
            <Show when={asking() && signedIn() && !on()}>
                <form class="me-handle" onSubmit={save}>
                    <label for="settings-handle">Choose a handle for your link</label>
                    <div class="me-handle-row">
                        <span class="mono muted">/u/</span>
                        <input
                            ref={(el) => (handleField = el)}
                            id="settings-handle"
                            class="me-input"
                            autocomplete="off"
                            spellcheck={false}
                            maxLength={30}
                        />
                        <button type="submit" class="me-btn primary" disabled={busy()}>
                            Turn on
                        </button>
                        <button type="button" class="me-btn" onClick={() => setAsking(false)}>
                            Cancel
                        </button>
                    </div>
                </form>
            </Show>
            <Show when={error()}>{(text) => <p class="me-error">{text()}</p>}</Show>
        </div>
    );
}

function PlanRow() {
    const [error, setError] = createSignal(false);
    const status = () => {
        const p = plan();
        const user = account();
        if (p === "pro") return user?.proUntil ? `Pro until ${fullDate(user.proUntil)}` : "Pro";
        if (p === "trial") {
            const days = trialDaysLeft();
            return `Trial, ${String(days)} ${days === 1 ? "day" : "days"} left`;
        }
        return "Free";
    };
    const manage = () => {
        setError(false);
        api.billing
            .portal()
            .then(({ url }) => {
                window.location.assign(url);
            })
            .catch(() => setError(true));
    };
    return (
        <div class="me-rowgroup">
            <Row label="Plan" help="Your badges stay whatever the plan.">
                <div class="me-plan">
                    <span data-testid={SETTINGS.plan}>{status()}</span>
                    <Switch>
                        <Match when={plan() === "pro"}>
                            <button
                                type="button"
                                class="me-btn"
                                data-testid={SETTINGS.manageBilling}
                                onClick={manage}
                            >
                                Manage billing
                            </button>
                        </Match>
                        <Match when={plan() !== "pro"}>
                            <A class="me-btn" href="/billing">
                                See Pro
                            </A>
                        </Match>
                    </Switch>
                </div>
            </Row>
            <Show when={error()}>
                <p class="me-error">The billing page didn't open. Please try again.</p>
            </Show>
        </div>
    );
}

function AccountRow() {
    const navigate = useNavigate();
    const leave = () => {
        signOut()
            .then(() => {
                navigate("/");
            })
            .catch(() => {
                navigate("/");
            });
    };
    return (
        <Show
            when={account()}
            fallback={
                <Row
                    label="Account"
                    help="Your badges are saved in this browser. Sign in to keep them on every device."
                >
                    <A class="me-btn" href="/sign-in">
                        Sign in
                    </A>
                </Row>
            }
        >
            {(user) => (
                <>
                    <Row label="Account" help={`Signed in as ${user().email}.`}>
                        <button
                            type="button"
                            class="me-btn"
                            data-testid={SETTINGS.signOut}
                            onClick={leave}
                        >
                            Sign out
                        </button>
                    </Row>
                    <DeleteRow />
                </>
            )}
        </Show>
    );
}

function DeleteRow() {
    const navigate = useNavigate();
    const [typed, setTyped] = createSignal("");
    const [busy, setBusy] = createSignal(false);
    const [error, setError] = createSignal(false);
    let dialog: HTMLDialogElement | undefined;
    let opener: HTMLButtonElement | undefined;

    const open = () => {
        setTyped("");
        setError(false);
        dialog?.showModal();
    };
    const close = () => {
        dialog?.close();
    };
    const confirm = () => {
        setBusy(true);
        setError(false);
        deleteAccount()
            .then(() => {
                dialog?.close();
                navigate("/");
            })
            .catch(() => setError(true))
            .finally(() => setBusy(false));
    };

    return (
        <Row
            label="Delete account"
            help="Removes your account and its progress for good. This can't be undone."
        >
            <button
                ref={(el) => (opener = el)}
                type="button"
                class="me-btn danger"
                data-testid={SETTINGS.deleteAccount}
                onClick={open}
            >
                Delete account
            </button>
            <dialog
                ref={(el) => (dialog = el)}
                class="me-dialog"
                aria-labelledby="delete-title"
                onClose={() => opener?.focus()}
            >
                <h2 id="delete-title">Delete your account?</h2>
                <p>
                    This deletes your account, every badge on it and its progress. A Pro
                    subscription is cancelled first.
                </p>
                <label for="delete-confirm">
                    Type <code>{DELETE_PHRASE}</code> to confirm.
                </label>
                <input
                    id="delete-confirm"
                    class="me-input"
                    data-testid={SETTINGS.deleteConfirm}
                    autocomplete="off"
                    spellcheck={false}
                    value={typed()}
                    onInput={(e) => setTyped(e.currentTarget.value)}
                />
                <Show when={error()}>
                    <p class="me-error">The account wasn't deleted. Please try again.</p>
                </Show>
                <div class="me-dialog-actions">
                    <button type="button" class="me-btn" onClick={close}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        class="me-btn danger-solid"
                        disabled={typed().trim().toLowerCase() !== DELETE_PHRASE || busy()}
                        onClick={confirm}
                    >
                        Delete account
                    </button>
                </div>
            </dialog>
        </Row>
    );
}
