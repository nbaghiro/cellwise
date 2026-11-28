// How a key press is written in events, hints and drills: "Cmd+D", "Ctrl+Shift+$", "Alt+=".

export type KeyboardOs = "mac" | "win";

const ARROWS: Record<string, string> = {
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
};

const SHIFTED_DIGITS: Record<string, string> = { Digit1: "!", Digit4: "$", Digit5: "%" };

const CODES: Record<string, string> = { Equal: "=", Semicolon: ";", Minus: "-", Comma: "," };

const MODIFIERS = new Set(["Control", "Meta", "Alt", "Shift"]);

function keyName(event: KeyboardEvent): string {
    const { code, key } = event;
    if (ARROWS[key]) return ARROWS[key];
    if (event.shiftKey && SHIFTED_DIGITS[code]) return SHIFTED_DIGITS[code];
    if (CODES[code]) return CODES[code];
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    if (key === " ") return "Space";
    return key.length === 1 ? key.toUpperCase() : key;
}

export function keyLabel(event: KeyboardEvent, os: KeyboardOs): string {
    const parts: string[] = [];
    if (event.ctrlKey) parts.push("Ctrl");
    if (event.metaKey) parts.push(os === "mac" ? "Cmd" : "Win");
    if (event.altKey) parts.push(os === "mac" ? "Option" : "Alt");
    if (event.shiftKey) parts.push("Shift");
    if (!MODIFIERS.has(event.key)) parts.push(keyName(event));
    return parts.join("+");
}

export function detectOs(): KeyboardOs {
    const platform = typeof navigator === "undefined" ? "" : navigator.userAgent;
    return /Mac|iPhone|iPad/.test(platform) ? "mac" : "win";
}
