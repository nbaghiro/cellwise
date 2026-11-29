// Shortcut drill: one card per shortcut, weakest first, pressed on the real keyboard in the
// learner's Mac or Windows keys. The queue, the key matching and the history rules live here so
// they can be tested without a browser; the renderer listens for keys and keeps the clock.
import { defineFormat } from "../core/format";
import { shortcutChord } from "../core/keys";
import type { Os, ShortcutId } from "../core/keys";
import type { StepSession } from "../core/session";
import type { SolutionAction, StepBase } from "../core/types";

interface DrillItemBase {
    /** Stable id, the key in the stored drill history, such as "fill". */
    readonly id: string;
    readonly name: string;
    /** A starting mastery from 0 to 100, used before there is any history. */
    readonly mastery: number;
}

/** A drill card: a chord pressed at once, or a KeyTips sequence pressed one key after another. */
export type DrillItem =
    | (DrillItemBase & { readonly shortcut: ShortcutId; readonly sequence?: undefined })
    | (DrillItemBase & {
          readonly shortcut?: undefined;
          /** Keys in order, such as ["Alt", "H", "B", "A"]. */
          readonly sequence: readonly string[];
          /** Only this keyboard has it; the other shows it for reference. */
          readonly os: Os;
      });

const keytip = (id: string, name: string, keys: string): DrillItem => ({
    id,
    name,
    sequence: ["Alt", ...keys.split("")],
    os: "win",
    mastery: 45,
});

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
    { id: "up", name: "Jump to the last filled cell above", shortcut: "jumpUp", mastery: 70 },
    {
        id: "edgeRight",
        name: "Jump to the edge of the data on the right",
        shortcut: "jumpRight",
        mastery: 70,
    },
    {
        id: "edgeLeft",
        name: "Jump to the edge of the data on the left",
        shortcut: "jumpLeft",
        mastery: 70,
    },
    { id: "end", name: "Go to the last used cell", shortcut: "end", mastery: 65 },
    {
        id: "edge",
        name: "Select to the last filled cell below",
        shortcut: "selectToEdgeDown",
        mastery: 45,
    },
    { id: "page", name: "Move down one screen", shortcut: "pageDown", mastery: 68 },
    { id: "fillsel", name: "Enter in every selected cell", shortcut: "fillSelection", mastery: 30 },
    { id: "col", name: "Select the whole column", shortcut: "selectColumn", mastery: 50 },
    keytip("kt-borders", "All borders", "HBA"),
    keytip("kt-wrap", "Wrap text", "HW"),
    keytip("kt-autofit", "AutoFit column width", "HOI"),
    keytip("kt-freeze-top", "Freeze the top row", "WFR"),
    keytip("kt-insert-rows", "Insert sheet rows", "HIR"),
    keytip("kt-paste-values", "Paste values", "HVV"),
];

export interface DrillStep extends StepBase {
    /** Item ids from DRILL_ITEMS; the reference's five when left out. */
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
 * do something in the sheet. KeyTips sequences are Excel's own and are drilled as keys alone.
 */
const NOT_IN_GRID: ReadonlySet<ShortcutId> = new Set<ShortcutId>();

export const inGrid = (item: DrillItem): boolean =>
    item.shortcut === undefined || !NOT_IN_GRID.has(item.shortcut);

/** The reference's "Today's drill": the cards a drill shows when it names none. */
const DEFAULT_ITEMS = ["fill", "sum", "cur", "edit", "jump"];

/** The step's items, or the reference's five, leaving out shortcuts the grid doesn't handle. */
export function drillItems(step: DrillStep): DrillItem[] {
    if (!step.items) return drillItems({ ...step, items: DEFAULT_ITEMS });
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
    const ranked = rank(step, history).filter((x) => !isReservedItem(x.item, os));
    const rounds = Math.max(0, ...ranked.map((x) => repsFor(x.mastery)));
    const queue: DrillItem[] = [];
    for (let k = 0; k < rounds; k++)
        for (const x of ranked) if (k < repsFor(x.mastery)) queue.push(x.item);
    return step.max ? queue.slice(0, step.max) : queue;
}

/**
 * Whether this item is only shown for reference on this keyboard: the browser keeps its keys, or
 * it belongs to the other keyboard.
 */
export const isReservedItem = (item: DrillItem, os: Os): boolean =>
    item.shortcut === undefined ? item.os !== os : isReserved(shortcutChord(item.shortcut, os));

/** Whether a drill has nothing to press on this keyboard because every item is the other's. */
export const otherKeyboardOnly = (step: DrillStep, os: Os): boolean => {
    const items = drillItems(step);
    return items.length > 0 && items.every((x) => x.shortcut === undefined && x.os !== os);
};

/** The keys to draw for an item, such as ["Ctrl", "D"] or ["Alt", "H", "B", "A"]. */
export function itemKeys(item: DrillItem, os: Os): string[] {
    if (item.shortcut !== undefined) return chordKeys(shortcutChord(item.shortcut, os), os);
    return item.sequence.map((k) => (k.length === 1 ? k.toUpperCase() : k));
}

/** How an item's keys read in a sentence: "Ctrl+D", or "Alt, H, B, A" for a sequence. */
export function itemLabel(item: DrillItem, os: Os): string {
    if (item.shortcut !== undefined) return chordLabel(shortcutChord(item.shortcut, os), os);
    return itemKeys(item, os).join(", ");
}

/**
 * Where a key press leaves a KeyTips sequence: "done" when it completes it, "next" when it's the
 * key after `at` keys, "wrong" otherwise.
 */
export function sequenceStep(
    sequence: readonly string[],
    at: number,
    key: string,
): "done" | "next" | "wrong" {
    const want = sequence[at];
    if (want?.toLowerCase() !== key.toLowerCase()) return "wrong";
    return at + 1 === sequence.length ? "done" : "next";
}

/** The reference solution for a drill: every card in the Windows queue with no history. */
export function drillSolution(step: DrillStep): SolutionAction[] {
    return drillQueue(step, "win").flatMap((item): SolutionAction[] =>
        item.shortcut !== undefined
            ? [{ do: "keys", shortcut: item.shortcut }]
            : item.sequence.map((key) => ({ do: "press", key })),
    );
}

/** A drill step with its reference solution filled in from its queue. */
export const withDrillSolution = (step: DrillStep): DrillStep => ({
    ...step,
    solution: drillSolution(step),
});

/** A drill being replayed: the queue left and the keys of a sequence pressed so far. */
const replays = new WeakMap<StepSession, { step: DrillStep; queue: DrillItem[]; at: number }>();

function replayDrill(step: DrillStep, action: SolutionAction, session: StepSession): boolean {
    if (action.do !== "keys" && action.do !== "press") return false;
    let state = replays.get(session);
    if (state?.step !== step) {
        state = { step, queue: drillQueue(step, "win"), at: 0 };
        replays.set(session, state);
        const tracked = state;
        session.bind({
            check: () => {
                if (!tracked.queue.length) session.pass({ lead: "Drill done." });
                else session.fail({ lead: `${String(tracked.queue.length)} cards are left.` });
            },
        });
    }
    const card = state.queue[0];
    if (!card) return true;
    if (card.shortcut !== undefined) {
        if (action.do === "keys" && action.shortcut === card.shortcut) state.queue.shift();
        return true;
    }
    if (action.do !== "press") return true;
    const result = sequenceStep(card.sequence, state.at, action.key);
    if (result === "done") {
        state.queue.shift();
        state.at = 0;
    } else state.at = result === "next" ? state.at + 1 : 0;
    return true;
}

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
    Digit3: { win: "#", mac: "#" },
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
            if (!drillQueue(step, os).length && !otherKeyboardOnly(step, os))
                problems.push(`Every shortcut in the drill is kept by the browser on ${os}`);
        }
        return problems;
    },
    replay: replayDrill,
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
