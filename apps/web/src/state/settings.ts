// The learner's settings: the keyboard their labels follow, and the name on their profile. Signed
// out they're stored under cellwise.settings.v1; signed in the account sync saves them.
import type { Os } from "@cellwise/exercises";
import { createEffect, createRoot, createSignal } from "solid-js";
import { markUnsaved } from "./notice";
import { currentSync } from "./progress";
import { browserStorage, persisted, readRecord, STORAGE } from "./storage";

interface StoredSettings {
    readonly keyboard: Os;
    /** Set once the learner names themselves; absent until then. */
    readonly name?: string;
}

const parseSettings = (raw: Record<string, unknown>): StoredSettings | null => {
    const { keyboard, name } = raw;
    if (keyboard !== "mac" && keyboard !== "win") return null;
    return typeof name === "string" && name.trim() ? { keyboard, name: name.trim() } : { keyboard };
};

/** The keyboard the platform reports: Mac on Apple devices, Windows everywhere else. */
export function detectedKeyboard(): Os {
    if (typeof navigator === "undefined") return "win";
    return /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "win";
}

const store = persisted<StoredSettings>(
    STORAGE.settings,
    () => ({ keyboard: detectedKeyboard() }),
    parseSettings,
);

const initial = store.load();
if (!initial.writable) markUnsaved();

const [settings, setSettings] = createSignal<StoredSettings>(initial.value);

/** The keyboard labels follow: the learner's choice, or the detected one until they choose. */
export const keyboard = (): Os => settings().keyboard;

/** The name the learner set, or null. */
export const name = (): string | null => settings().name ?? null;

/** The name to show: the learner's, or "You" until they set one. */
export const displayName = (): string => name() ?? "You";

/** Initials for the avatar, from the name; "Y" for "You". */
export function initials(): string {
    const words = displayName().split(/\s+/).filter(Boolean);
    const first = words[0]?.[0] ?? "";
    const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
    return (first + last).toUpperCase();
}

function save(change: (s: StoredSettings) => StoredSettings): void {
    if (currentSync().mode === "account") {
        setSettings(change(settings()));
        return;
    }
    const r = store.update(change, settings());
    if (!r.saved) markUnsaved();
    setSettings(r.value);
}

const ignore = () => undefined;

export function setKeyboard(os: Os): void {
    save((s) => ({ ...s, keyboard: os }));
    currentSync().saveSettings({ keyboard: os }).catch(ignore);
}

/** Saves a new name. A blank one keeps the previous name and returns false. */
export function setName(next: string): boolean {
    const trimmed = next.trim().slice(0, 80);
    if (!trimmed) return false;
    save((s) => ({ ...s, name: trimmed }));
    currentSync().saveSettings({ name: trimmed }).catch(ignore);
    return true;
}

/** Shows the account's settings once signed in, without writing them to this browser. */
export function applyAccountSettings(account: { keyboard: Os; name: string | null }): void {
    setSettings(
        account.name
            ? { keyboard: account.keyboard, name: account.name }
            : { keyboard: account.keyboard },
    );
}

/** Goes back to this browser's settings, after sign-out. */
export function reloadLocalSettings(): void {
    setSettings(store.load().value);
}

/** Whether the learner chose a keyboard in this browser, for the first sign-in merge. */
export function storedKeyboard(): Os | null {
    const r = readRecord(browserStorage(), STORAGE.settings, parseSettings);
    return r.state === "ok" ? r.value.keyboard : null;
}

if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
        if (currentSync().mode !== "local") return;
        if (e.key !== null && e.key !== STORAGE.settings) return;
        const loaded = store.load();
        if (loaded.writable) setSettings(loaded.value);
    });
}

if (typeof document !== "undefined")
    createRoot(() => {
        createEffect(() => {
            document.documentElement.dataset["os"] = keyboard();
        });
    });
