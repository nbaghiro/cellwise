// Small versioned records in browser storage, for the drill history and task-run bests. A value
// that doesn't parse is replaced on the next save; one written by a newer version is left alone;
// blocked storage leaves the session working on defaults.

const VERSION = 1;

type Read<T> = { readonly state: "ok"; readonly value: T } | { readonly state: "newer" | "none" };

function read<T>(key: string, parse: (raw: Record<string, unknown>) => T | null): Read<T> {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return { state: "none" };
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== "object" || parsed === null) return { state: "none" };
        const record = parsed as Record<string, unknown>;
        if (typeof record["version"] === "number" && record["version"] > VERSION)
            return { state: "newer" };
        if (record["version"] !== VERSION) return { state: "none" };
        const value = parse(record);
        return value ? { state: "ok", value } : { state: "none" };
    } catch {
        return { state: "none" };
    }
}

export interface Store<T> {
    load(): T;
    /** Reads the stored value again and saves the update over it. */
    update(change: (current: T) => T): void;
    /** Removes the stored value. */
    clear(): void;
}

export function store<T extends object>(
    key: string,
    empty: () => T,
    parse: (raw: Record<string, unknown>) => T | null,
): Store<T> {
    return {
        load() {
            const r = read(key, parse);
            return r.state === "ok" ? r.value : empty();
        },
        update(change) {
            const r = read(key, parse);
            if (r.state === "newer") return;
            const next = change(r.state === "ok" ? r.value : empty());
            try {
                localStorage.setItem(key, JSON.stringify({ ...next, version: VERSION }));
            } catch {
                // Full or blocked storage: the session carries on without saving.
            }
        },
        clear() {
            try {
                localStorage.removeItem(key);
            } catch {
                // Blocked storage holds nothing to clear.
            }
        },
    };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export interface DrillRecord {
    readonly keys: Readonly<
        Record<string, { readonly seen: number; readonly missed: number; readonly lastAt: string }>
    >;
}

export const drillStore = store<DrillRecord>(
    "cellwise.drill.v1",
    () => ({ keys: {} }),
    (raw) => {
        const keys = raw["keys"];
        if (!isRecord(keys)) return null;
        const out: Record<string, { seen: number; missed: number; lastAt: string }> = {};
        for (const [id, v] of Object.entries(keys)) {
            if (!isRecord(v)) continue;
            const { seen, missed, lastAt } = v;
            if (typeof seen === "number" && typeof missed === "number")
                out[id] = { seen, missed, lastAt: typeof lastAt === "string" ? lastAt : "" };
        }
        return { keys: out };
    },
);

export interface RunsRecord {
    readonly best: Readonly<Record<string, number>>;
}

export const runsStore = store<RunsRecord>(
    "cellwise.runs.v1",
    () => ({ best: {} }),
    (raw) => {
        const best = raw["best"];
        if (!isRecord(best)) return null;
        const out: Record<string, number> = {};
        for (const [id, v] of Object.entries(best)) if (typeof v === "number" && v > 0) out[id] = v;
        return { best: out };
    },
);

/** Clears the drill history and task-run bests, which belong to whoever was signed in. */
export function clearLocalHistory(): void {
    drillStore.clear();
    runsStore.clear();
}
