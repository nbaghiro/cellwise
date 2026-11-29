// Shortcuts that copy and solutions can name. The chords match the grid, the drills and the e2e
// suite's key table, so "[[fillDown]]" in a hint reads "Ctrl+D" or "Cmd+D" for the learner.

export type Os = "mac" | "win";

interface Chord {
    readonly win: string;
    readonly mac: string;
}

const both = (chord: string): Chord => ({ win: chord, mac: chord });
const mod = (key: string): Chord => ({ win: `Control+${key}`, mac: `Meta+${key}` });

export const SHORTCUTS = {
    edit: { win: "F2", mac: "Control+U" },
    cycleRef: { win: "F4", mac: "Meta+T" },
    fillDown: mod("D"),
    fillRight: mod("R"),
    fillSelection: mod("Enter"),
    bold: mod("B"),
    undo: mod("Z"),
    selectRegion: mod("A"),
    currency: mod("Shift+Digit4"),
    percent: mod("Shift+Digit5"),
    number: mod("Shift+Digit1"),
    dateFormat: mod("Shift+Digit3"),
    today: both("Control+Semicolon"),
    autoSum: { win: "Alt+Equal", mac: "Meta+Shift+KeyT" },
    jumpDown: mod("ArrowDown"),
    jumpUp: mod("ArrowUp"),
    jumpLeft: mod("ArrowLeft"),
    jumpRight: mod("ArrowRight"),
    selectToEdgeDown: mod("Shift+ArrowDown"),
    home: mod("Home"),
    end: mod("End"),
    rowStart: both("Home"),
    pageDown: both("PageDown"),
    pageUp: both("PageUp"),
    pageRight: both("Alt+PageDown"),
    selectRow: both("Shift+Space"),
    selectColumn: both("Control+Space"),
    revealActive: mod("Backspace"),
    flashFill: both("Control+KeyE"),
    insertChart: both("Alt+F1"),
    toggleFilter: { win: "Control+Shift+KeyL", mac: "Meta+Shift+KeyF" },
} as const satisfies Record<string, Chord>;

export type ShortcutId = keyof typeof SHORTCUTS;

export const isShortcutId = (value: string): value is ShortcutId => Object.hasOwn(SHORTCUTS, value);

const NAMES: Readonly<Record<string, Chord>> = {
    Control: both("Ctrl"),
    Meta: { win: "Win", mac: "Cmd" },
    Alt: { win: "Alt", mac: "Option" },
    Digit4: both("$"),
    Digit5: both("%"),
    Digit1: both("!"),
    Digit3: both("#"),
    Equal: both("="),
    Semicolon: both(";"),
    ArrowDown: both("↓"),
    ArrowUp: both("↑"),
    ArrowLeft: both("←"),
    ArrowRight: both("→"),
};

/** The key chord in Playwright's spelling, such as "Control+D". */
export function shortcutChord(id: ShortcutId, os: Os): string {
    return SHORTCUTS[id][os];
}

/** How copy writes a shortcut, such as "Cmd+D" or "Ctrl+D". */
export function shortcutLabel(id: ShortcutId, os: Os): string {
    return shortcutChord(id, os)
        .split("+")
        .map((part) => NAMES[part]?.[os] ?? part.replace(/^Key/, ""))
        .join("+");
}
