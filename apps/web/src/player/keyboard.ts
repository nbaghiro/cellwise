import type { Os } from "@cellwise/exercises";

const SETTINGS_KEY = "cellwise.settings.v1";

/** The keyboard the learner chose in settings, or the one the browser reports. */
export function keyboardOs(): Os {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (typeof parsed === "object" && parsed !== null && "keyboard" in parsed) {
            const keyboard = parsed.keyboard;
            if (keyboard === "mac" || keyboard === "win") return keyboard;
        }
    } catch {
        // Blocked or broken storage falls back to the browser's platform.
    }
    return /Mac|iPhone|iPad/.test(navigator.userAgent) ? "mac" : "win";
}
