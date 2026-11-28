// The sign-in screen: Continue with Google, or email with a password. A new account confirms its
// email with a code; a forgotten password is reset with a code too. Whatever this browser holds is
// merged into the account afterwards, and the screen goes back to where the learner came from.
import { iconParts } from "@cellwise/brand";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { createEffect, createSignal, Match, onCleanup, Show, Switch } from "solid-js";
import { forgetBillingIntent, resumeBillingIntent } from "../billing";
import { isApiError } from "../lib/api";
import { account } from "../state";
import { ACCOUNT } from "../testids";
import { Svg } from "../ui/svg";
import { authApi, googleUrl, PASSWORD_MIN } from "./auth-api";
import type { Signed } from "./auth-api";
import { markSigningIn, signedIn } from "./session";
import "./account.css";

type Mode = "sign-in" | "sign-up" | "code" | "forgot" | "reset";

const HEADINGS: Record<Mode, string> = {
    "sign-in": "Sign in",
    "sign-up": "Create your account",
    code: "Check your email",
    forgot: "Reset your password",
    reset: "Choose a new password",
};

const SUBMIT: Record<Mode, string> = {
    "sign-in": "Sign in",
    "sign-up": "Create account",
    code: "Verify",
    forgot: "Send code",
    reset: "Save and sign in",
};

const GOOGLE_ERRORS: Readonly<Record<string, string>> = {
    cancelled: "Google sign-in was cancelled.",
    failed: "Google sign-in didn't finish. Try again.",
};

const CODE_MISMATCH = "That code didn't match. Check it, or send a new one.";

const firstValue = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** A path in the app to come back to; anything else goes to the library. */
const safeReturn = (value: string | undefined) =>
    value?.startsWith("/") && !value.startsWith("//") && !value.startsWith("/sign-in")
        ? value
        : "/";

function messageFor(err: unknown, mode: Mode): string {
    if (!isApiError(err)) return "Something went wrong. Try again.";
    if (err.code === "network")
        return "Couldn't reach Cellwise. Check your connection and try again.";
    if (err.code === "rate_limited") return "Too many attempts. Wait a few minutes and try again.";
    if (err.status === 401) return "That email or password didn't match.";
    if (err.issues.some((i) => i.path[0] === "code")) return CODE_MISMATCH;
    if (mode === "code" || mode === "reset") return CODE_MISMATCH;
    return err.issues[0]?.message ?? "Something went wrong. Try again.";
}

export function SignIn() {
    const navigate = useNavigate();
    const [params] = useSearchParams<{ return?: string; google?: string }>();
    const returnTo = () => safeReturn(firstValue(params.return));
    const [mode, setMode] = createSignal<Mode>("sign-in");
    const [name, setName] = createSignal("");
    const [email, setEmail] = createSignal("");
    const [password, setPassword] = createSignal("");
    const [code, setCode] = createSignal("");
    const [error, setError] = createSignal<string | null>(
        GOOGLE_ERRORS[firstValue(params.google) ?? ""] ?? null,
    );
    const [note, setNote] = createSignal<string | null>(null);
    const [shortPassword, setShortPassword] = createSignal(false);
    const [busy, setBusy] = createSignal(false);
    let finishing = false;
    // Leaving without signing in drops a plan button pressed before, so it can't fire later.
    onCleanup(() => {
        if (!finishing) forgetBillingIntent();
    });

    // Signed in already: the library, not this form.
    createEffect(() => {
        if (account() && !finishing) navigate("/", { replace: true });
    });

    const go = (next: Mode, line: string | null = null) => {
        setMode(next);
        setError(null);
        setNote(line);
        setShortPassword(false);
        setCode("");
    };

    const finish = async (signed: Signed) => {
        finishing = true;
        const merging = signedIn(signed.user, signed.created, true);
        // A plan button pressed while signed out carries on to Checkout or the trial instead.
        if (!resumeBillingIntent()) navigate(returnTo(), { replace: true });
        await merging;
    };

    const needsNewPassword = () => mode() === "sign-up" || mode() === "reset";

    const run = async () => {
        if (busy()) return;
        if (needsNewPassword() && password().length < PASSWORD_MIN) {
            setShortPassword(true);
            return;
        }
        setBusy(true);
        setError(null);
        try {
            switch (mode()) {
                case "sign-in":
                    await finish(await authApi.signIn(email(), password()));
                    break;
                case "sign-up": {
                    const next = await authApi.signUp({
                        name: name().trim(),
                        email: email(),
                        password: password(),
                    });
                    if (next === "code") go("code", `We sent a code to ${email()}.`);
                    else {
                        setPassword("");
                        go("sign-in", "Enter your password to sign in.");
                    }
                    break;
                }
                case "code":
                    await finish(await authApi.verify(email(), code()));
                    break;
                case "forgot":
                    await authApi.requestReset(email());
                    setPassword("");
                    go("reset", `If ${email()} has an account, we sent it a code.`);
                    break;
                case "reset":
                    await finish(await authApi.confirmReset(email(), code(), password()));
                    break;
            }
        } catch (err) {
            setError(messageFor(err, mode()));
        } finally {
            setBusy(false);
        }
    };

    const resend = async () => {
        setError(null);
        try {
            if (mode() === "reset") await authApi.requestReset(email());
            else
                await authApi.signUp({ name: name().trim(), email: email(), password: password() });
            setNote(`We sent a new code to ${email()}.`);
        } catch (err) {
            setError(messageFor(err, "sign-up"));
        }
    };

    const google = () => {
        markSigningIn();
        location.assign(googleUrl(returnTo()));
    };

    return (
        <div class="page acct-page">
            <form
                class="acct-card"
                data-testid={ACCOUNT.signIn}
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    run().catch(() => undefined);
                }}
            >
                <h1>{HEADINGS[mode()]}</h1>
                <p class="muted">Your progress in this browser will be kept when you sign in.</p>

                <Show when={mode() === "sign-in" || mode() === "sign-up"}>
                    <button
                        type="button"
                        class="acct-btn acct-google"
                        data-testid={ACCOUNT.google}
                        onClick={google}
                    >
                        <Svg parts={iconParts("globe")} />
                        Continue with Google
                    </button>
                    <div class="acct-or" aria-hidden="true">
                        <span>or use your email</span>
                    </div>
                </Show>

                <Show when={note()}>
                    <p class="acct-note">{note()}</p>
                </Show>

                <Show when={mode() === "sign-up"}>
                    <label class="acct-field">
                        <span>Name</span>
                        <input
                            class="acct-input"
                            data-testid={ACCOUNT.name}
                            name="name"
                            autocomplete="name"
                            maxLength={80}
                            required
                            value={name()}
                            onInput={(e) => setName(e.currentTarget.value)}
                        />
                    </label>
                </Show>

                <Show when={mode() !== "code" && mode() !== "reset"}>
                    <label class="acct-field">
                        <span>Email</span>
                        <input
                            class="acct-input"
                            data-testid={ACCOUNT.email}
                            type="email"
                            name="email"
                            autocomplete="email"
                            required
                            value={email()}
                            onInput={(e) => setEmail(e.currentTarget.value.trim())}
                        />
                    </label>
                </Show>

                <Show when={mode() === "code" || mode() === "reset"}>
                    <label class="acct-field">
                        <span>Code from the email</span>
                        <input
                            class="acct-input acct-code"
                            data-testid={ACCOUNT.code}
                            name="code"
                            inputMode="numeric"
                            autocomplete="one-time-code"
                            maxLength={12}
                            required
                            value={code()}
                            onInput={(e) => setCode(e.currentTarget.value.trim())}
                        />
                    </label>
                </Show>

                <Show when={mode() !== "code" && mode() !== "forgot"}>
                    <label class="acct-field">
                        <span>{mode() === "reset" ? "New password" : "Password"}</span>
                        <input
                            class="acct-input"
                            data-testid={ACCOUNT.password}
                            type="password"
                            name="password"
                            autocomplete={needsNewPassword() ? "new-password" : "current-password"}
                            required
                            value={password()}
                            onInput={(e) => {
                                setPassword(e.currentTarget.value);
                                setShortPassword(false);
                            }}
                        />
                        <Show when={needsNewPassword()}>
                            <span class="acct-hint" data-state={shortPassword() ? "bad" : "idle"}>
                                Use at least {PASSWORD_MIN} characters.
                            </span>
                        </Show>
                    </label>
                </Show>

                <Show when={error()}>
                    <p class="acct-error" data-testid={ACCOUNT.error} role="alert">
                        {error()}
                    </p>
                </Show>

                <button
                    type="submit"
                    class="acct-btn primary acct-submit"
                    data-testid={ACCOUNT.submit}
                    disabled={busy()}
                >
                    {SUBMIT[mode()]}
                </button>

                <div class="acct-links">
                    <Switch>
                        <Match when={mode() === "sign-in"}>
                            <button
                                type="button"
                                class="acct-link"
                                data-testid={ACCOUNT.switchMode}
                                onClick={() => {
                                    go("sign-up");
                                }}
                            >
                                Create an account
                            </button>
                            <button
                                type="button"
                                class="acct-link"
                                data-testid={ACCOUNT.forgot}
                                onClick={() => {
                                    go("forgot");
                                }}
                            >
                                Forgot your password?
                            </button>
                        </Match>
                        <Match when={mode() === "sign-up"}>
                            <button
                                type="button"
                                class="acct-link"
                                data-testid={ACCOUNT.switchMode}
                                onClick={() => {
                                    go("sign-in");
                                }}
                            >
                                I already have an account
                            </button>
                        </Match>
                        <Match when={true}>
                            <Show when={mode() === "code" || mode() === "reset"}>
                                <button
                                    type="button"
                                    class="acct-link"
                                    onClick={() => {
                                        resend().catch(() => undefined);
                                    }}
                                >
                                    Resend the code
                                </button>
                            </Show>
                            <button
                                type="button"
                                class="acct-link"
                                data-testid={ACCOUNT.switchMode}
                                onClick={() => {
                                    go("sign-in");
                                }}
                            >
                                Back to sign in
                            </button>
                        </Match>
                    </Switch>
                </div>
            </form>
        </div>
    );
}
