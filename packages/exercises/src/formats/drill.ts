// Shortcut drill: one card per shortcut, weakest first, pressed on the real keyboard in the
// learner's Mac or Windows keys. The queue, the key matching and the history rules live here so
// they can be tested without a browser; the renderer listens for keys and keeps the clock.
import { defineFormat } from "../core/format";
import { shortcutChord } from "../core/keys";
import type { Os, ShortcutId } from "../core/keys";
import type { StepBase } from "../core/types";

export interface DrillItem {
    /** Stable id, the key in the stored drill history, such as "fill". */
    readonly id: string;
    readonly name: string;
    readonly shortcut: ShortcutId;
    /** A starting mastery from 0 to 100, used before there is any history. */
    readonly mastery: number;
}

export const DRILL_ITEMS: readonly DrillItem[] = [
    { id: "fill", name: "Fill down", shortcut: "fillDown", mastery: 82 },
    { id: "sum", name: "AutoSum", shortcut: "autoSum", mastery: 38 },
    { id: "cur", name: "Currency format", shortcut: "currency", mastery: 26 },
    { id: "edit", name: "Edit the active cell", shortcut: "edit", mastery: 61 },
    { id: "filter", name: "Turn filters on or off", shortcut: "toggleFilter", mastery: 18 },
    { id: "jump", name: "Jump to the last filled cell below", shortcut: "jumpDown", mastery: 90 },
    { id: "bold", name: "Bold", shortcut: "bold", mastery: 95 },
    { id: "pct", name: "Percent format", shortcut: "percent", mastery: 44 },
    { id: "right", name: "Fill right", shortcut: "fillRight", mastery: 70 },
    { id: "num", name: "Number format", shortcut: "number", mastery: 50 },
    { id: "region", name: "Select the current region", shortcut: "selectRegion", mastery: 60 },
    { id: "row", name: "Select the whole row", shortcut: "selectRow", mastery: 55 },
    { id: "home", name: "Go to A1", shortcut: "home", mastery: 75 },
    { id: "lock", name: "Cycle $ signs on a reference", shortcut: "cycleRef", mastery: 35 },
];

export interface DrillStep extends StepBase {
    /** Item ids from DRILL_ITEMS; the first five when left out. */
    readonly items?: readonly string[];
    /** At most this many cards. */
    readonly max?: number;
}

/** What the browser keeps for itself, so a page never sees it. Drills leave these out. */
const RESERVED = [
    /^(Control|Meta)\+(KeyW|KeyT|KeyN|KeyQ|Tab|W|T|N|Q)$/,
    /^(Control|Meta)\+Shift\+(KeyW|KeyT|KeyN|W|T|N)$/,
    /^Alt\+F4$/,
];

export function isReserved(chord: string): boolean {
    return RESERVED.some((re) => re.test(chord));
}

/**
 * Shortcuts the grid doesn't act on yet. A drill never asks for one, so the keys it teaches always
 * do something in the sheet.
 */
const NOT_IN_GRID: ReadonlySet<ShortcutId> = new Set(["toggleFilter"]);

export const inGrid = (item: DrillItem): boolean => !NOT_IN_GRID.has(item.shortcut);

/** The step's items, or the first five, leaving out shortcuts the grid doesn't handle. */
export function drillItems(step: DrillStep): DrillItem[] {
    if (!step.items) return DRILL_ITEMS.filter(inGrid).slice(0, 5);
    return step.items.flatMap((id) => DRILL_ITEMS.find((x) => x.id === id) ?? []).filter(inGrid);
}

export interface DrillHistoryEntry {
    readonly seen: number;
    readonly missed: number;
    readonly lastAt: string;
}

export type DrillHistory = Readonly<Record<string, DrillHistoryEntry>>;

/** Mastery from stored history, or the item's own starting value without any. */
export function masteryOf(item: DrillItem, history: DrillHistory): number {
    const h = history[item.id];
    if (!h || h.seen <= 0) return item.mastery;
    return Math.round(100 * (1 - Math.min(h.missed, h.seen) / h.seen));
}

/** Weaker shortcuts get more reps. */
const repsFor = (mastery: number) => (mastery < 40 ? 3 : mastery < 70 ? 2 : 1);

interface Ranked {
    readonly item: DrillItem;
    readonly mastery: number;
}

function rank(step: DrillStep, history: DrillHistory): Ranked[] {
    return drillItems(step)
        .map((item, i) => ({ item, i, h: history[item.id], mastery: masteryOf(item, history) }))
        .sort((a, b) => {
            if (a.h || b.h) {
                const missed = (b.h?.missed ?? 0) - (a.h?.missed ?? 0);
                if (missed) return missed;
                const seen = (a.h?.seen ?? 0) - (b.h?.seen ?? 0);
                if (seen) return seen;
            }
            return a.mastery - b.mastery || a.i - b.i;
        });
}

/** Every item weakest first: most missed, then least seen; the starting mastery without history. */
export function drillOrder(step: DrillStep, history: DrillHistory = {}): DrillItem[] {
    return rank(step, history).map((x) => x.item);
}

/**
 * The cards in order: weakest first, weaker ones repeated in later rounds. Shortcuts the browser
 * keeps on this keyboard are left out.
 */
export function drillQueue(step: DrillStep, os: Os, history: DrillHistory = {}): DrillItem[] {
    const ranked = rank(step, history).filter(
        (x) => !isReserved(shortcutChord(x.item.shortcut, os)),
    );
    const rounds = Math.max(0, ...ranked.map((x) => repsFor(x.mastery)));
    const queue: DrillItem[] = [];
    for (let k = 0; k < rounds; k++)
        for (const x of ranked) if (k < repsFor(x.mastery)) queue.push(x.item);
    return step.max ? queue.slice(0, step.max) : queue;
}

/** Whether the browser keeps this item's keys on this keyboard, so it's only shown for reference. */
export const isReservedItem = (item: DrillItem, os: Os): boolean =>
    isReserved(shortcutChord(item.shortcut, os));

export interface KeyPress {
    readonly code: string;
    readonly key: string;
    readonly ctrlKey: boolean;
    readonly metaKey: boolean;
    readonly altKey: boolean;
    readonly shiftKey: boolean;
}

const MODIFIER_KEYS = new Set(["Control", "Meta", "Alt", "Shift", "AltGraph", "CapsLock", "Fn"]);

/**
 * A key press as a chord in Playwright's spelling, such as "Control+Shift+Digit4", or null for a
 * press the drill ignores: a modifier on its own, or a plain character with no modifier.
 */
export function pressedChord(e: KeyPress): string | null {
    if (MODIFIER_KEYS.has(e.key)) return null;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;
    if (plain && e.key.length === 1) return null;
    const mods = [
        ...(e.ctrlKey ? ["Control"] : []),
        ...(e.metaKey ? ["Meta"] : []),
        ...(e.altKey ? ["Alt"] : []),
        ...(e.shiftKey ? ["Shift"] : []),
    ];
    const key = e.code || e.key;
    return [...mods, key].join("+");
}

const ORDER = ["Control", "Meta", "Alt", "Shift"];

function normalise(chord: string): string {
    const parts = chord.split("+");
    const key = parts.pop() ?? "";
    const code = /^[A-Z]$/.test(key) ? `Key${key}` : key;
    const mods = parts.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    return [...mods, code].join("+");
}

/** Whether a pressed chord is the shortcut on this keyboard. */
export function matchesShortcut(chord: string, shortcut: ShortcutId, os: Os): boolean {
    return normalise(chord) === normalise(shortcutChord(shortcut, os));
}

const NAMES: Readonly<Record<string, { readonly win: string; readonly mac: string }>> = {
    Control: { win: "Ctrl", mac: "Ctrl" },
    Meta: { win: "Win", mac: "Cmd" },
    Alt: { win: "Alt", mac: "Option" },
    Digit4: { win: "$", mac: "$" },
    Digit5: { win: "%", mac: "%" },
    Digit1: { win: "!", mac: "!" },
    Equal: { win: "=", mac: "=" },
    Semicolon: { win: ";", mac: ";" },
    ArrowDown: { win: "↓", mac: "↓" },
    ArrowUp: { win: "↑", mac: "↑" },
    ArrowLeft: { win: "←", mac: "←" },
    ArrowRight: { win: "→", mac: "→" },
    Space: { win: "Space", mac: "Space" },
    Escape: { win: "Esc", mac: "Esc" },
};

/** How a chord reads for the learner, as shortcutLabel writes it: "Ctrl+Shift+$", "Cmd+D". */
export function chordLabel(chord: string, os: Os): string {
    return chord
        .split("+")
        .map((part) => NAMES[part]?.[os] ?? part.replace(/^(Key|Digit)/, ""))
        .join("+");
}

/** The parts of a chord as separate keys, for drawing each one. */
export const chordKeys = (chord: string, os: Os): string[] => chordLabel(chord, os).split("+");

export interface DrillTally {
    readonly id: string;
    readonly name: string;
    /** Seconds per right answer. */
    readonly times: readonly number[];
    readonly misses: number;
}

export interface DrillStats {
    readonly reps: number;
    readonly average: number;
}

export function drillStats(tallies: readonly DrillTally[]): DrillStats {
    const times = tallies.flatMap((t) => t.times);
    const average = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    return { reps: times.length, average };
}

/** The stored history after a drill: seen and missed add up, lastAt moves to now. */
export function nextHistory(
    history: DrillHistory,
    tallies: readonly DrillTally[],
    now: Date,
): Record<string, DrillHistoryEntry> {
    const out: Record<string, DrillHistoryEntry> = { ...history };
    for (const t of tallies) {
        const asked = t.times.length + t.misses;
        if (!asked) continue;
        const before = history[t.id];
        out[t.id] = {
            seen: (before?.seen ?? 0) + asked,
            missed: (before?.missed ?? 0) + t.misses,
            lastAt: now.toISOString(),
        };
    }
    return out;
}

const drill = defineFormat<DrillStep>({
    id: "drill",
    label: "Shortcut drill",
    icon: "keyboard",
    kicker: "Shortcut drill",
    family: "drill",
    description:
        "One shortcut at a time on your own keyboard, weakest first, with your time on each.",
    desktopOnly: true,
    live: false,
    idle: () => "Press each shortcut on your keyboard.",
    validate(step) {
        const problems: string[] = [];
        for (const id of step.items ?? [])
            if (!DRILL_ITEMS.some((x) => x.id === id)) problems.push(`No drill item called ${id}`);
        for (const x of DRILL_ITEMS)
            if (step.items?.includes(x.id) && !inGrid(x))
                problems.push(`The grid doesn't handle ${x.id} yet, so a drill can't ask for it`);
        for (const os of ["win", "mac"] as const) {
            if (!drillQueue(step, os).length)
                problems.push(`Every shortcut in the drill is kept by the browser on ${os}`);
        }
        return problems;
    },
    sample: {
        format: "drill",
        steps: [
            {
                format: "drill",
                title: "Today's drill",
                task: "Press each shortcut when its card comes up. The ones you miss come back.",
                concept:
                    "The queue starts with the shortcuts you miss most. A wrong press shows the right keys, and that card returns a few cards later.",
                layout: "split",
            },
        ],
    },
});

export default drill;
