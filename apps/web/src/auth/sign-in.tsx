// /sign-in: Continue with Google, or email and password.
import { A, useLocation, useNavigate } from "@solidjs/router";
import { createSignal, onMount } from "solid-js";
import { authApi, googleUrl } from "../account/auth-api";
import { sessionLapsed, signedIn } from "../account/session";
import { AUTH } from "../testids";
import {
    apiProblem,
    checkEmail,
    Field,
    focusFirstError,
    FormError,
    FormNote,
    GoogleButton,
    MESSAGES,
    Submit,
} from "./form";
import type { FieldErrors } from "./form";
import { AuthFrame, takePickedAccount } from "./frame";
import type { PickedAccount } from "./frame";
import { planIntent, readAuthState, useAuthPage } from "./page";
import { afterAuth, AUTH_PATHS, authHref } from "./return";

const GOOGLE_ERRORS: Readonly<Record<string, string>> = {
    cancelled: "Google sign-in was cancelled. You can try again or use your email.",
    failed: "Google sign-in didn't finish. Try again.",
    "not-set-up": "Sign-in isn't set up yet.",
};

export function SignInPage() {
    const { returnTo, param } = useAuthPage();
    const location = useLocation();
    const navigate = useNavigate();
    const carried = readAuthState(location.state);
    const picked = takePickedAccount();
    const [email, setEmail] = createSignal(picked?.email ?? carried.email ?? "");
    const [password, setPassword] = createSignal(picked?.password ?? "");
    const [errors, setErrors] = createSignal<FieldErrors>({});
    const [problem, setProblem] = createSignal<string | null>(null);
    const [googleProblem, setGoogleProblem] = createSignal<string | null>(
        GOOGLE_ERRORS[param("google")] ?? null,
    );
    const lapse = sessionLapsed();
    const note =
        carried.note ??
        (lapse ? "Your session ended. Sign in again to go back to where you were." : null);
    const [busy, setBusy] = createSignal(false);
    let form: HTMLFormElement | undefined;

    const submit = async () => {
        if (busy()) return;
        const found: FieldErrors = {};
        const emailError = checkEmail(email());
        if (emailError) found.email = emailError;
        if (!password()) found.password = MESSAGES.passwordMissing;
        setErrors(found);
        setProblem(null);
        setGoogleProblem(null);
        if (Object.keys(found).length > 0) {
            focusFirstError(form, found);
            return;
        }
        setBusy(true);
        try {
            const signed = await authApi.signIn(email(), password());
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

    // The picker fills the form and leaves the person to press Sign in.
    const fill = (account: PickedAccount) => {
        setEmail(account.email);
        setPassword(account.password);
        setErrors({});
        setProblem(null);
        form?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
    };
    onMount(() => {
        if (picked) fill(picked);
    });

    const google = () => {
        window.location.assign(googleUrl(afterAuth(returnTo())));
    };

    return (
        <AuthFrame screen="sign-in" title="Sign in" onPick={fill}>
            <h1>Sign in</h1>
            <p class="au-lead">Pick up where you left off.</p>
            <FormNote text={note} />
            <FormNote text={planIntent(returnTo())} />
            <GoogleButton onClick={google} busy={busy()} problem={googleProblem()} />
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
                    aside={
                        <a
                            class="au-link au-small"
                            href={authHref(AUTH_PATHS.forgot, returnTo())}
                            data-testid={AUTH.forgot}
                            onClick={(event) => {
                                event.preventDefault();
                                navigate(authHref(AUTH_PATHS.forgot, returnTo()), {
                                    state: { email: email() },
                                });
                            }}
                        >
                            Forgot your password?
                        </a>
                    }
                />
                <FormError text={problem()} />
                <Submit label="Sign in" busyLabel="Signing in…" busy={busy()} />
            </form>
            <p class="au-switch">
                New to Cellwise?{" "}
                <A
                    class="au-link"
                    href={authHref(AUTH_PATHS.signUp, returnTo())}
                    data-testid={AUTH.toSignUp}
                >
                    Create an account
                </A>
            </p>
        </AuthFrame>
    );
}
