// Where progress and settings go besides this browser. Signed out it's nowhere: the local sync
// keeps everything in browser storage. The account sync sends opens, finishes and settings to the
// API, and installs itself with useSync() from the state module after sign-in.
import type { ExerciseProgress, Keyboard } from "@cellwise/contract";
import type { Accessor } from "solid-js";
import type { Os } from "@cellwise/exercises";

/**
 * local: signed out, saved in this browser only. saving and saved: an account write in flight or
 * done. pending: the last write failed; it's kept here and sent again later.
 */
export type SyncStatus = "local" | "saving" | "saved" | "pending";

export interface SettingsChange {
    readonly keyboard?: Os;
    readonly name?: string;
}

export interface Sync {
    /**
     * local keeps progress in browser storage. account keeps it in memory for the session and
     * sends every change to the API, so a shared browser doesn't hold an account's progress.
     */
    readonly mode: "local" | "account";
    readonly status: Accessor<SyncStatus>;
    /** An exercise was opened. */
    open(exerciseId: string, at: string): Promise<void>;
    /** An exercise was finished; the API keeps the first finish. */
    finish(exerciseId: string, at: string): Promise<void>;
    /** The learner changed a setting. */
    saveSettings(change: SettingsChange): Promise<void>;
    /** The account's whole record, to show on load and on focus. Null signed out. */
    pull(): Promise<readonly ExerciseProgress[] | null>;
}

const local = (): SyncStatus => "local";

/** Signed out: nothing leaves the browser. */
export const localSync: Sync = {
    mode: "local",
    status: local,
    open: () => Promise.resolve(),
    finish: () => Promise.resolve(),
    saveSettings: () => Promise.resolve(),
    pull: () => Promise.resolve(null),
};

/** The browser writes "win"; the account stores "windows". */
export const toAccountKeyboard = (os: Os): Keyboard => (os === "mac" ? "mac" : "windows");
export const fromAccountKeyboard = (keyboard: Keyboard): Os => (keyboard === "mac" ? "mac" : "win");
