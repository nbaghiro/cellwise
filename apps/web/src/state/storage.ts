// Versioned records in browser storage, by the rules in .docs/e2e-surfaces.md "Browser storage":
// a value that doesn't parse is ignored and replaced on the next save; one with a version this
// build doesn't know is left alone and the session runs on defaults; a blocked or full store keeps
// the session working. Writes read the stored value first and merge into it.

export const STORAGE = {
    outbox: "cellwise.outbox.v1",
    settings: "cellwise.settings.v1",
    ui: "cellwise.ui.v1",
    runs: "cellwise.runs.v1",
    drill: "cellwise.drill.v1",
} as const;

export const VERSION = 1;

/** Where an older build kept signed-out progress. Nothing reads it; startup removes it. */
const LEGACY_PROGRESS = "cellwise.progress.v1";

export function dropLegacyProgress(store: KeyValue | null = browserStorage()): void {
    try {
        store?.removeItem(LEGACY_PROGRESS);
    } catch {
        // Blocked storage holds nothing to remove.
    }
}

/** What a read found. "newer" and "blocked" mean nothing may be written this session. */
export type Read<T> =
    | { readonly state: "ok"; readonly value: T }
    | { readonly state: "none" | "invalid" | "newer" | "blocked" };

/** Where records live: localStorage in the browser, a map in tests. */
export interface KeyValue {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

/** The browser's localStorage, or null when touching it throws (blocked site data). */
export function browserStorage(): KeyValue | null {
    try {
        const store = globalThis.localStorage;
        return typeof store === "object" ? store : null;
    } catch {
        return null;
    }
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

export function readRecord<T>(
    store: KeyValue | null,
    key: string,
    parse: (raw: Record<string, unknown>) => T | null,
): Read<T> {
    if (!store) return { state: "blocked" };
    let raw: string | null;
    try {
        raw = store.getItem(key);
    } catch {
        return { state: "blocked" };
    }
    if (raw === null) return { state: "none" };
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return { state: "invalid" };
    }
    if (!isRecord(parsed)) return { state: "invalid" };
    const version = parsed["version"];
    if (typeof version === "number" && version > VERSION) return { state: "newer" };
    if (version !== VERSION) return { state: "invalid" };
    const value = parse(parsed);
    return value ? { state: "ok", value } : { state: "invalid" };
}

/** True when the write landed. */
export function writeRecord(store: KeyValue | null, key: string, value: object): boolean {
    if (!store) return false;
    try {
        store.setItem(key, JSON.stringify({ version: VERSION, ...value }));
        return true;
    } catch {
        return false;
    }
}

export interface Persisted<T> {
    /** The stored value, or the empty one when there's nothing usable. */
    load(): { value: T; writable: boolean };
    /**
     * Reads the stored value again, applies the change and saves it. Returns the new value, and
     * whether it was saved. With a newer version stored it changes nothing on disk.
     */
    update(change: (current: T) => T, fallback: T): { value: T; saved: boolean };
}

export function persisted<T extends object>(
    key: string,
    empty: () => T,
    parse: (raw: Record<string, unknown>) => T | null,
    storage: () => KeyValue | null = browserStorage,
): Persisted<T> {
    return {
        load() {
            const r = readRecord(storage(), key, parse);
            if (r.state === "ok") return { value: r.value, writable: true };
            return { value: empty(), writable: r.state !== "newer" && r.state !== "blocked" };
        },
        update(change, fallback) {
            const store = storage();
            const r = readRecord(store, key, parse);
            if (r.state === "newer" || r.state === "blocked")
                return { value: change(fallback), saved: false };
            const value = change(r.state === "ok" ? r.value : empty());
            return { value, saved: writeRecord(store, key, value) };
        },
    };
}
