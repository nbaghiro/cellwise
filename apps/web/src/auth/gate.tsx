// The sign-in gate around every app page. Until the session check answers it shows a quiet wait,
// and a signed-out visit goes to sign-in with the page as the return path. A session that ends
// while the app is open keeps the page mounted under a sign-in prompt, so an exercise in progress
// carries on where it was. If the API can't be reached at all, it says so and offers a retry.
import { iconParts, markParts } from "@cellwise/brand";
import { useLocation, useNavigate } from "@solidjs/router";
import { createEffect, createSignal, onMount, Show, untrack } from "solid-js";
import type { JSX } from "solid-js";
import { authApi } from "../account/auth-api";
import {
    checkSession,
    sessionKnown,
    sessionLapsed,
    sessionUnreachable,
    signedIn,
} from "../account/session";
import type { Lapse } from "../account/session";
import { account } from "../state";
import { AUTH, ERROR } from "../testids";
import { Svg } from "../ui/svg";
import {
    apiProblem,
    checkEmail,
    Field,
    focusFirstError,
    FormError,
    MESSAGES,
    Submit,
} from "./form";
import type { FieldErrors } from "./form";
import { AUTH_PATHS, authHref } from "./return";
import "./auth.css";

/** The mark on paper while the session check runs. */
export function GateWait() {
    return (
        <div class="gate-wait" data-testid={AUTH.gateWait} aria-busy="true">
            <Svg parts={markParts({ size: "28px" })} />
            <span class="au-sr">Loading Cellwise</span>
        </div>
    );
}

/** The API can't be reached: says so, with a retry that checks the session again. */
export function Unreachable() {
    return (
        <div class="gate-wait gate-down" data-testid={ERROR.root} role="alert">
            <Svg parts={markParts({ size: "28px" })} />
            <h1>Cellwise can't be reached</h1>
            <p>Check your connection, then try again.</p>
            <button
                type="button"
                class="au-btn au-submit"
                data-testid={ERROR.retry}
                onClick={() => {
                    checkSession().catch(() => undefined);
                }}
            >
                <Svg parts={iconParts("refresh-cw")} />
                Try again
            </button>
        </div>
    );
}

export function Gate(props: { children: JSX.Element }) {
    const location = useLocation();
    const navigate = useNavigate();
    const here = () => location.pathname + location.search + location.hash;
    createEffect(() => {
        if (!sessionKnown() || account() || sessionLapsed() || sessionUnreachable()) return;
        navigate(authHref(AUTH_PATHS.signIn, here()), { replace: true });
    });
    const shown = () => account() !== null || sessionLapsed() !== null;
    return (
        <Show
            when={shown()}
            fallback={
                <Show when={sessionUnreachable()} fallback={<GateWait />}>
                    <Unreachable />
                </Show>
            }
        >
            {props.children}
            <Show when={!account() && sessionLapsed()} keyed>
                {(lapse) => (
                    <LapseDialog
                        lapse={lapse}
                        otherWays={() => {
                            navigate(authHref(AUTH_PATHS.signIn, here()));
                        }}
                    />
                )}
            </Show>
        </Show>
    );
}

const LAPSE_COPY: Readonly<Record<Lapse["reason"], { title: string; text: string }>> = {
    expired: {
        title: "Your session ended",
        text: "Sign in again to carry on. This page stays as you left it.",
    },
    "signed-out": {
        title: "You were signed out",
        text: "Cellwise was signed out in another tab. Sign in again to carry on. This page stays as you left it.",
    },
};

/**
 * Signs in again over the page, without leaving it. Signing in as another account reloads the page,
 * so nothing of the first account's stays on screen.
 */
function LapseDialog(props: { lapse: Lapse; otherWays: () => void }) {
    const [email, setEmail] = createSignal(untrack(() => props.lapse.email));
    const [password, setPassword] = createSignal("");
    const [errors, setErrors] = createSignal<FieldErrors>({});
    const [problem, setProblem] = createSignal<string | null>(null);
    const [busy, setBusy] = createSignal(false);
    let dialog: HTMLDialogElement | undefined;
    let form: HTMLFormElement | undefined;
    const copy = () => LAPSE_COPY[props.lapse.reason];

    onMount(() => {
        dialog?.showModal();
        form?.querySelector<HTMLInputElement>('[name="password"]')?.focus();
    });

    const submit = async () => {
        if (busy()) return;
        const found: FieldErrors = {};
        const emailError = checkEmail(email());
        if (emailError) found.email = emailError;
        if (!password()) found.password = MESSAGES.passwordMissing;
        setErrors(found);
        setProblem(null);
        if (Object.keys(found).length > 0) {
            focusFirstError(form, found);
            return;
        }
        setBusy(true);
        try {
            const signed = await authApi.signIn(email(), password());
            if (signed.user.id !== props.lapse.account) {
                location.reload();
                return;
            }
            await signedIn(signed.user, signed.created);
        } catch (err) {
            const p = apiProblem(err, false);
            if (p.field) setErrors({ [p.field]: p.text });
            else setProblem(p.text);
            setPassword("");
            form?.querySelector<HTMLInputElement>('[name="password"]')?.focus();
        } finally {
            setBusy(false);
        }
    };

    return (
        <dialog
            ref={(el) => (dialog = el)}
            class="au-lapse"
            data-testid={AUTH.lapse}
            data-reason={props.lapse.reason}
            aria-labelledby="lapse-title"
            aria-describedby="lapse-text"
            onCancel={(event) => {
                event.preventDefault();
            }}
        >
            <h2 id="lapse-title">{copy().title}</h2>
            <p id="lapse-text" class="au-lead">
                {copy().text}
            </p>
            <form
                ref={(el) => (form = el)}
                class="au-form"
                data-testid={AUTH.form}
                noValidate
                aria-busy={busy() ? "true" : undefined}
                onSubmit={(event) => {
                    event.preventDefault();
                    submit().catch(() => undefined);
                }}
            >
                <Field
                    name="email"
                    label="Email"
                    testid={AUTH.email}
                    type="email"
                    autocomplete="email"
                    inputMode="email"
                    value={email()}
                    error={errors().email}
                    busy={busy()}
                    onInput={(v) => {
                        setEmail(v.trim());
                        setErrors((e) => ({ ...e, email: undefined }));
                    }}
                />
                <Field
                    name="password"
                    label="Password"
                    testid={AUTH.password}
                    type="password"
                    autocomplete="current-password"
                    value={password()}
                    error={errors().password}
                    busy={busy()}
                    onInput={(v) => {
                        setPassword(v);
                        setErrors((e) => ({ ...e, password: undefined }));
                    }}
                />
                <FormError text={problem()} />
                <Submit label="Sign in" busyLabel="Signing in…" busy={busy()} />
            </form>
            <p class="au-switch">
                <button
                    type="button"
                    class="au-link"
                    data-testid={AUTH.otherWays}
                    onClick={() => {
                        dialog?.close();
                        props.otherWays();
                    }}
                >
                    Sign in with Google or reset your password
                </button>
                <span class="au-hint"> This leaves the page, so work on it isn't kept.</span>
            </p>
        </dialog>
    );
}
