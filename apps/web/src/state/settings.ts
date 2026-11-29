// The learner's settings: the keyboard their labels follow, and the name on their profile. Both
// belong to the account and the account sync saves them. This browser also keeps the last keyboard
// under cellwise.settings.v1, so labels are right before the account answers and on the dev
// harness pages, which run without an account.
import type { Os } from "@cellwise/exercises";
import { createEffect, createRoot, createSignal } from "solid-js";
import { currentSync } from "./progress";
import { persisted, STORAGE } from "./storage";

interface Settings {
    readonly keyboard: Os;
    /** The account's name; absent until it has one. */
    readonly name?: string;
}

const parseKeyboard = (raw: Record<string, unknown>): { keyboard: Os } | null => {
    const { keyboard } = raw;
    return keyboard === "mac" || keyboard === "win" ? { keyboard } : null;
};

/** The keyboard the browser reports: Mac on Apple devices, Windows everywhere else. */
export function detectedKeyboard(): Os {
    if (typeof navigator === "undefined") return "win";
    return /Mac|iPhone|iPad/.test(navigator.userAgent) ? "mac" : "win";
}

const store = persisted<{ keyboard: Os }>(
    STORAGE.settings,
    () => ({ keyboard: detectedKeyboard() }),
    parseKeyboard,
);

const [settings, setSettings] = createSignal<Settings>({ keyboard: store.load().value.keyboard });

/** The keyboard labels follow: the account's choice, or this browser's until it answers. */
export const keyboard = (): Os => settings().keyboard;

/** The name on the account, or null. */
export const name = (): string | null => settings().name ?? null;

/** The name to show: the account's, or "You" until it has one. */
export const displayName = (): string => name() ?? "You";

/** Initials for the avatar, from the name; "Y" for "You". */
export function initials(): string {
    const words = displayName().split(/\s+/).filter(Boolean);
    const first = words[0]?.[0] ?? "";
    const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
    return (first + last).toUpperCase();
}

const remember = (os: Os) => {
    store.update(() => ({ keyboard: os }), { keyboard: os });
};

const ignore = () => undefined;

export function setKeyboard(os: Os): void {
    setSettings((s) => ({ ...s, keyboard: os }));
    remember(os);
    currentSync().saveSettings({ keyboard: os }).catch(ignore);
}

/** Saves a new name. A blank one keeps the previous name and returns false. */
export function setName(next: string): boolean {
    const trimmed = next.trim().slice(0, 80);
    if (!trimmed) return false;
    setSettings((s) => ({ ...s, name: trimmed }));
    currentSync().saveSettings({ name: trimmed }).catch(ignore);
    return true;
}

/** Shows the account's settings, and remembers its keyboard for the next visit. */
export function applyAccountSettings(account: { keyboard: Os; name: string | null }): void {
    setSettings(
        account.name
            ? { keyboard: account.keyboard, name: account.name }
            : { keyboard: account.keyboard },
    );
    remember(account.keyboard);
}

/** Forgets the account's name after sign-out, keeping the keyboard. */
export function clearAccountSettings(): void {
    setSettings((s) => ({ keyboard: s.keyboard }));
}

if (typeof document !== "undefined")
    createRoot(() => {
        createEffect(() => {
            document.documentElement.dataset["os"] = keyboard();
        });
    });
