// Pieces the auth forms share: a labelled field with its hint and inline error, the Google button,
// the form-level message, and the rules that turn input and API answers into specific messages.
import { iconParts } from "@cellwise/brand";
import { createSignal, createUniqueId, Show } from "solid-js";
import type { JSX } from "solid-js";
import { isApiError } from "../lib/api";
import { AUTH } from "../testids";
import { Svg } from "../ui/svg";

export type FieldName = "name" | "email" | "password" | "code";

export type FieldErrors = Partial<Record<FieldName, string | undefined>>;

export const PASSWORD_MIN = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MESSAGES = {
    nameMissing: "Enter your name.",
    emailMissing: "Enter your email address.",
    emailInvalid: "Enter an email address like name@example.com.",
    passwordMissing: "Enter your password.",
    passwordShort: `Use at least ${String(PASSWORD_MIN)} characters.`,
    codeMissing: "Enter the code from the email.",
    codeMismatch: "That code didn't match. Check it, or send a new one.",
    wrongPassword: "That email or password didn't match. Check them and try again.",
    network: "Couldn't reach Cellwise. Check your connection and try again.",
    rateLimited: "Too many attempts. Wait a few minutes and try again.",
    unknown: "Something went wrong. Please try again.",
} as const;

export function checkEmail(value: string): string | undefined {
    if (!value) return MESSAGES.emailMissing;
    return EMAIL.test(value) ? undefined : MESSAGES.emailInvalid;
}

export function checkNewPassword(value: string): string | undefined {
    if (!value) return MESSAGES.passwordShort;
    return value.length < PASSWORD_MIN ? MESSAGES.passwordShort : undefined;
}

const FIELDS: readonly FieldName[] = ["name", "email", "password", "code"];

/** What an API failure means for the form: a message under one field, or one for the form. */
export function apiProblem(err: unknown, codeStep: boolean): { field?: FieldName; text: string } {
    if (!isApiError(err)) return { text: MESSAGES.unknown };
    if (err.code === "network") return { text: MESSAGES.network };
    if (err.code === "rate_limited") return { text: MESSAGES.rateLimited };
    if (err.status === 401) return { text: MESSAGES.wrongPassword };
    const issue = err.issues[0];
    const field = FIELDS.find((f) => f === issue?.path[0]);
    if (field === "code" || (codeStep && !field))
        return { field: "code", text: MESSAGES.codeMismatch };
    if (field) return { field, text: issue?.message ?? MESSAGES.unknown };
    return { text: MESSAGES.unknown };
}

/** Moves focus to the first field with an error, in the order they appear. */
export function focusFirstError(form: HTMLFormElement | undefined, errors: FieldErrors): void {
    const first = FIELDS.find((f) => errors[f]);
    if (first) form?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
}

interface FieldProps {
    readonly name: FieldName;
    readonly label: string;
    readonly testid: string;
    readonly value: string;
    readonly onInput: (value: string) => void;
    readonly error?: string | undefined;
    readonly hint?: string;
    readonly type?: "text" | "email" | "password";
    readonly autocomplete?: string;
    readonly inputMode?: "text" | "email" | "numeric";
    readonly maxLength?: number;
    /** Sits at the end of the label row, such as the forgotten password link. */
    readonly aside?: JSX.Element;
    readonly mono?: boolean;
}

/** A labelled input. Its hint and its error are tied to it for screen readers. */
export function Field(props: FieldProps) {
    const id = createUniqueId();
    const [shown, setShown] = createSignal(false);
    const isPassword = () => props.type === "password";
    const described = () =>
        [props.error ? `${id}-error` : "", props.hint && !props.error ? `${id}-hint` : ""]
            .filter(Boolean)
            .join(" ") || undefined;
    return (
        <div class="au-field" data-state={props.error ? "bad" : "idle"}>
            <div class="au-label-row">
                <label for={id}>{props.label}</label>
                {props.aside}
            </div>
            <div class="au-control" classList={{ "has-toggle": isPassword() }}>
                <input
                    id={id}
                    class="au-input"
                    classList={{ mono: props.mono === true }}
                    data-testid={props.testid}
                    name={props.name}
                    type={isPassword() && shown() ? "text" : (props.type ?? "text")}
                    autocomplete={props.autocomplete}
                    inputMode={props.inputMode}
                    maxLength={props.maxLength}
                    spellcheck={false}
                    autocapitalize={props.name === "name" ? "words" : "off"}
                    aria-invalid={props.error ? "true" : undefined}
                    aria-describedby={described()}
                    value={props.value}
                    onInput={(e) => {
                        props.onInput(e.currentTarget.value);
                    }}
                />
                <Show when={isPassword()}>
                    <button
                        type="button"
                        class="au-toggle"
                        data-testid={AUTH.showPassword}
                        aria-pressed={shown()}
                        aria-controls={id}
                        onClick={() => setShown(!shown())}
                    >
                        {shown() ? "Hide" : "Show"}
                        <span class="au-sr"> password</span>
                    </button>
                </Show>
            </div>
            <Show when={props.hint && !props.error}>
                <p id={`${id}-hint`} class="au-hint">
                    {props.hint}
                </p>
            </Show>
            <Show when={props.error}>
                <p
                    id={`${id}-error`}
                    class="au-field-error"
                    data-testid={AUTH.fieldError}
                    data-field={props.name}
                >
                    <Svg parts={iconParts("circle-alert")} />
                    <span>{props.error}</span>
                </p>
            </Show>
        </div>
    );
}

/** A message about the whole form. Announced as soon as it appears. */
export function FormError(props: { text: string | null }) {
    return (
        <div class="au-error-slot" role="alert">
            <Show when={props.text}>
                <p class="au-error" data-testid={AUTH.error}>
                    <Svg parts={iconParts("circle-alert")} />
                    <span>{props.text}</span>
                </p>
            </Show>
        </div>
    );
}

/** What just happened, such as a code being sent. Read out politely. */
export function FormNote(props: { text: string | null }) {
    return (
        <div role="status">
            <Show when={props.text}>
                <p class="au-note" data-testid={AUTH.note}>
                    <Svg parts={iconParts("check")} />
                    <span>{props.text}</span>
                </p>
            </Show>
        </div>
    );
}

/** Google's G, which its sign-in buttons carry. */
function GoogleG() {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
            />
            <path
                fill="#34A853"
                d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.7H.96v2.33A9 9 0 0 0 9 18z"
            />
            <path
                fill="#FBBC05"
                d="M3.96 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3-2.33z"
            />
            <path
                fill="#EA4335"
                d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3 2.33C4.67 5.16 6.66 3.58 9 3.58z"
            />
        </svg>
    );
}

export function GoogleButton(props: { onClick: () => void }) {
    return (
        <>
            <button
                type="button"
                class="au-btn au-google"
                data-testid={AUTH.google}
                onClick={() => {
                    props.onClick();
                }}
            >
                <GoogleG />
                Continue with Google
            </button>
            <div class="au-or" aria-hidden="true">
                <span>or with email</span>
            </div>
        </>
    );
}

export function Submit(props: { label: string; busyLabel: string; busy: boolean }) {
    return (
        <button
            type="submit"
            class="au-btn au-submit"
            data-testid={AUTH.submit}
            aria-disabled={props.busy ? "true" : undefined}
        >
            {props.busy ? props.busyLabel : props.label}
        </button>
    );
}
