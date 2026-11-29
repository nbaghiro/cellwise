// Where progress and settings go: the signed-in account. The account sync sends opens, finishes and
// settings to the API and installs itself with useSync() from the state module after sign-in.
// Before that, and on the dev harness pages, nothing is sent anywhere.
import type { ExerciseProgress, Keyboard } from "@cellwise/contract";
import type { Accessor } from "solid-js";
import type { Os } from "@cellwise/exercises";

/**
 * off: no account yet. saving and saved: an account write in flight or done. pending: the last
 * write failed; it's kept in the account's outbox and sent again later.
 */
export type SyncStatus = "off" | "saving" | "saved" | "pending";

export interface SettingsChange {
    readonly keyboard?: Os;
    readonly name?: string;
}

export interface Sync {
    readonly status: Accessor<SyncStatus>;
    /** An exercise was opened. */
    open(exerciseId: string, at: string): Promise<void>;
    /** An exercise was finished; the API keeps the first finish. */
    finish(exerciseId: string, at: string): Promise<void>;
    /** The learner changed a setting. */
    saveSettings(change: SettingsChange): Promise<void>;
    /** The account's whole record, to show on load and on focus. Null without an account. */
    pull(): Promise<readonly ExerciseProgress[] | null>;
}

const off = (): SyncStatus => "off";

/** No account: nothing is sent or kept. */
export const noSync: Sync = {
    status: off,
    open: () => Promise.resolve(),
    finish: () => Promise.resolve(),
    saveSettings: () => Promise.resolve(),
    pull: () => Promise.resolve(null),
};

/** The browser writes "win"; the account stores "windows". */
export const toAccountKeyboard = (os: Os): Keyboard => (os === "mac" ? "mac" : "windows");
export const fromAccountKeyboard = (keyboard: Keyboard): Os => (keyboard === "mac" ? "mac" : "win");
