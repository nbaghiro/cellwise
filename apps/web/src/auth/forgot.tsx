// /forgot-password: the email to send a code to, then the code and a new password, which signs in.
// The answer is the same whether or not the email has an account.
import { A, useLocation } from "@solidjs/router";
import { createSignal, Match, Switch } from "solid-js";
import { authApi } from "../account/auth-api";
import { signedIn } from "../account/session";
import { AUTH } from "../testids";
import {
    apiProblem,
    checkEmail,
    checkNewPassword,
    Field,
    focusFirstError,
    FormError,
    FormNote,
    MESSAGES,
    PASSWORD_MIN,
    Submit,
} from "./form";
import type { FieldErrors } from "./form";
import { AuthFrame } from "./frame";
import { readAuthState, useAuthPage } from "./page";
import { AUTH_PATHS, authHref } from "./return";

export function ForgotPage() {
    const { returnTo } = useAuthPage();
    const location = useLocation();
    const [step, setStep] = createSignal<"email" | "reset">("email");
    const [email, setEmail] = createSignal(readAuthState(location.state).email ?? "");
    const [code, setCode] = createSignal("");
    const [password, setPassword] = createSignal("");
    const [errors, setErrors] = createSignal<FieldErrors>({});
    const [problem, setProblem] = createSignal<string | null>(null);
    const [note, setNote] = createSignal<string | null>(null);
    const [busy, setBusy] = createSignal(false);
    let form: HTMLFormElement | undefined;

    const fail = (err: unknown) => {
        const p = apiProblem(err, step() === "reset");
        if (p.field) {
            const found = { [p.field]: p.text };
            setErrors(found);
            focusFirstError(form, found);
        } else setProblem(p.text);
    };

    const submit = async () => {
        if (busy()) return;
        const found: FieldErrors = {};
        if (step() === "email") {
            const emailError = checkEmail(email());
            if (emailError) found.email = emailError;
        } else {
            if (!code()) found.code = MESSAGES.codeMissing;
            const passwordError = checkNewPassword(password());
            if (passwordError) found.password = passwordError;
        }
        setErrors(found);
        setProblem(null);
        if (Object.keys(found).length > 0) {
            focusFirstError(form, found);
            return;
        }
        setBusy(true);
        try {
            if (step() === "email") {
                await authApi.requestReset(email());
                setStep("reset");
                setNote(`If ${email()} has an account, we sent it a code.`);
                queueMicrotask(() =>
                    form?.querySelector<HTMLInputElement>('[name="code"]')?.focus(),
                );
            } else {
                const signed = await authApi.confirmReset(email(), code(), password());
                await signedIn(signed.user, signed.created);
            }
        } catch (err) {
            fail(err);
        } finally {
            setBusy(false);
        }
    };

    const resend = async () => {
        setProblem(null);
        setErrors({});
        try {
            await authApi.requestReset(email());
            setNote(`We sent a new code to ${email()}, if it has an account.`);
        } catch (err) {
            fail(err);
        }
    };

    const backToSignIn = () => (
        <A
            class="au-link"
            href={authHref(AUTH_PATHS.signIn, returnTo())}
            state={{ email: email() }}
            data-testid={AUTH.toSignIn}
        >
            Back to sign in
        </A>
    );

    const onSubmit = (event: SubmitEvent) => {
        event.preventDefault();
        submit().catch(() => undefined);
    };

    return (
        <Switch>
            <Match when={step() === "email"}>
                <AuthFrame screen="forgot" title="Reset your password">
                    <h1>Reset your password</h1>
                    <p class="au-lead">
                        Enter the email you use for Cellwise. We'll send a code you can use to
                        choose a new password.
                    </p>
                    <form
                        ref={(el) => (form = el)}
                        class="au-form"
                        data-testid={AUTH.form}
                        noValidate
                        aria-busy={busy() ? "true" : undefined}
                        onSubmit={onSubmit}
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
                            onInput={(v) => {
                                setEmail(v.trim());
                                setErrors((e) => ({ ...e, email: undefined }));
                            }}
                        />
                        <FormError text={problem()} />
                        <Submit label="Send code" busyLabel="Sending…" busy={busy()} />
                    </form>
                    <p class="au-switch">{backToSignIn()}</p>
                </AuthFrame>
            </Match>
            <Match when={step() === "reset"}>
                <AuthFrame screen="reset" title="Choose a new password">
                    <h1>Choose a new password</h1>
                    <p class="au-lead">
                        Enter the code from the email and a new password for{" "}
                        <b class="au-email">{email()}</b>.
                    </p>
                    <FormNote text={note()} />
                    <form
                        ref={(el) => (form = el)}
                        class="au-form"
                        data-testid={AUTH.form}
                        noValidate
                        aria-busy={busy() ? "true" : undefined}
                        onSubmit={onSubmit}
                    >
                        <Field
                            name="code"
                            label="Code from the email"
                            testid={AUTH.code}
                            autocomplete="one-time-code"
                            inputMode="numeric"
                            maxLength={12}
                            mono
                            value={code()}
                            error={errors().code}
                            onInput={(v) => {
                                setCode(v.trim());
                                setErrors((e) => ({ ...e, code: undefined }));
                            }}
                        />
                        <Field
                            name="password"
                            label="New password"
                            testid={AUTH.password}
                            type="password"
                            autocomplete="new-password"
                            hint={`Use at least ${String(PASSWORD_MIN)} characters.`}
                            value={password()}
                            error={errors().password}
                            onInput={(v) => {
                                setPassword(v);
                                setErrors((e) => ({ ...e, password: undefined }));
                            }}
                        />
                        <FormError text={problem()} />
                        <Submit label="Save and sign in" busyLabel="Saving…" busy={busy()} />
                    </form>
                    <p class="au-switch au-row">
                        <button
                            type="button"
                            class="au-link"
                            data-testid={AUTH.resend}
                            onClick={() => {
                                resend().catch(() => undefined);
                            }}
                        >
                            Send a new code
                        </button>
                        {backToSignIn()}
                    </p>
                </AuthFrame>
            </Match>
        </Switch>
    );
}
