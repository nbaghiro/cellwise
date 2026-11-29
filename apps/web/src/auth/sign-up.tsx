// /sign-up: name, email and password, then the code from the email. An email that already has an
// account goes to sign-in, without saying whether it exists.
import { A, useNavigate } from "@solidjs/router";
import { createSignal, Match, Show, Switch } from "solid-js";
import { authApi, googleUrl } from "../account/auth-api";
import { signedIn } from "../account/session";
import { SITE_LINKS } from "../lib/site";
import { AUTH } from "../testids";
import {
    apiProblem,
    checkEmail,
    checkNewPassword,
    Field,
    focusFirstError,
    FormError,
    FormNote,
    GoogleButton,
    MESSAGES,
    PASSWORD_MIN,
    ResendButton,
    Submit,
} from "./form";
import type { FieldErrors } from "./form";
import { AuthFrame } from "./frame";
import { planIntent, useAuthPage } from "./page";
import { afterAuth, AUTH_PATHS, authHref } from "./return";

export function SignUpPage() {
    const { returnTo } = useAuthPage();
    const navigate = useNavigate();
    const [step, setStep] = createSignal<"details" | "code">("details");
    const [name, setName] = createSignal("");
    const [email, setEmail] = createSignal("");
    const [password, setPassword] = createSignal("");
    const [code, setCode] = createSignal("");
    const [errors, setErrors] = createSignal<FieldErrors>({});
    const [problem, setProblem] = createSignal<string | null>(null);
    const [note, setNote] = createSignal<string | null>(null);
    const [busy, setBusy] = createSignal(false);
    let form: HTMLFormElement | undefined;

    const details = { name: () => name().trim(), email, password };

    const fail = (err: unknown) => {
        const p = apiProblem(err, step() === "code");
        if (p.field) {
            const found = { [p.field]: p.text };
            setErrors(found);
            focusFirstError(form, found);
        } else setProblem(p.text);
    };

    const sendDetails = async () => {
        const next = await authApi.signUp({
            name: details.name(),
            email: email(),
            password: password(),
        });
        if (next === "sign-in") {
            navigate(authHref(AUTH_PATHS.signIn, returnTo()), {
                state: { email: email(), note: "Sign in with your password to continue." },
            });
            return;
        }
        setStep("code");
        setCode("");
        setNote(null);
        queueMicrotask(() => form?.querySelector<HTMLInputElement>('[name="code"]')?.focus());
    };

    const submit = async () => {
        if (busy()) return;
        const found: FieldErrors = {};
        if (step() === "details") {
            if (!details.name()) found.name = MESSAGES.nameMissing;
            const emailError = checkEmail(email());
            if (emailError) found.email = emailError;
            const passwordError = checkNewPassword(password());
            if (passwordError) found.password = passwordError;
        } else if (!code()) found.code = MESSAGES.codeMissing;
        setErrors(found);
        setProblem(null);
        if (Object.keys(found).length > 0) {
            focusFirstError(form, found);
            return;
        }
        setBusy(true);
        try {
            if (step() === "details") await sendDetails();
            else {
                const signed = await authApi.verify(email(), code());
                await signedIn(signed.user, signed.created);
            }
        } catch (err) {
            fail(err);
        } finally {
            setBusy(false);
        }
    };

    const resend = async (): Promise<boolean> => {
        setProblem(null);
        setErrors({});
        try {
            await authApi.signUp({ name: details.name(), email: email(), password: password() });
            setNote(`We sent a new code to ${email()}.`);
            return true;
        } catch (err) {
            fail(err);
            return false;
        }
    };

    const intent = () => planIntent(returnTo());

    return (
        <Switch>
            <Match when={step() === "details"}>
                <AuthFrame screen="sign-up" title="Create your account">
                    <h1>Create your account</h1>
                    <Show
                        when={intent()}
                        fallback={
                            <p class="au-lead">
                                Free to start: the Excel starter course and the first exercise of
                                every unit.
                            </p>
                        }
                    >
                        <div class="au-lead-note">
                            <FormNote text={intent()} />
                        </div>
                    </Show>
                    <GoogleButton
                        busy={busy()}
                        onClick={() => {
                            window.location.assign(googleUrl(afterAuth(returnTo())));
                        }}
                    />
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
                            name="name"
                            label="Name"
                            testid={AUTH.name}
                            autocomplete="name"
                            maxLength={80}
                            value={name()}
                            error={errors().name}
                            busy={busy()}
                            onInput={(v) => {
                                setName(v);
                                setErrors((e) => ({ ...e, name: undefined }));
                            }}
                        />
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
                            autocomplete="new-password"
                            hint={`Use at least ${String(PASSWORD_MIN)} characters.`}
                            value={password()}
                            error={errors().password}
                            busy={busy()}
                            onInput={(v) => {
                                setPassword(v);
                                setErrors((e) => ({ ...e, password: undefined }));
                            }}
                        />
                        <FormError text={problem()} />
                        <Submit label="Create account" busyLabel="Creating…" busy={busy()} />
                        <p class="au-fine">
                            By creating an account you agree to the{" "}
                            <a class="au-link" href={SITE_LINKS.terms}>
                                terms
                            </a>{" "}
                            and the{" "}
                            <a class="au-link" href={SITE_LINKS.privacy}>
                                privacy policy
                            </a>
                            .
                        </p>
                    </form>
                    <p class="au-switch">
                        Already have an account?{" "}
                        <A
                            class="au-link"
                            href={authHref(AUTH_PATHS.signIn, returnTo())}
                            data-testid={AUTH.toSignIn}
                        >
                            Sign in
                        </A>
                    </p>
                </AuthFrame>
            </Match>
            <Match when={step() === "code"}>
                <AuthFrame screen="verify" title="Check your email">
                    <h1>Check your email</h1>
                    <p class="au-lead">
                        We sent a code to <b class="au-email">{email()}</b>. Enter it to finish
                        creating your account.
                    </p>
                    <FormNote text={intent()} />
                    <FormNote text={note()} tone="done" />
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
                            name="code"
                            label="Code from the email"
                            testid={AUTH.code}
                            autocomplete="one-time-code"
                            inputMode="numeric"
                            maxLength={12}
                            mono
                            value={code()}
                            error={errors().code}
                            busy={busy()}
                            onInput={(v) => {
                                setCode(v.trim());
                                setErrors((e) => ({ ...e, code: undefined }));
                            }}
                        />
                        <FormError text={problem()} />
                        <Submit label="Verify and continue" busyLabel="Checking…" busy={busy()} />
                    </form>
                    <p class="au-switch au-row">
                        <ResendButton onResend={resend} />
                        <button
                            type="button"
                            class="au-link"
                            onClick={() => {
                                setStep("details");
                                setErrors({});
                                setProblem(null);
                            }}
                        >
                            Use a different email
                        </button>
                    </p>
                </AuthFrame>
            </Match>
        </Switch>
    );
}
