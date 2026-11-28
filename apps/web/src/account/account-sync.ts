// The sync for a signed-in learner: every open, finish and settings change goes to the API. A write
// that can't get there waits in the account's outbox in browser storage and goes with the next
// merge, so nothing is lost offline, with the API down or after the session ends.
import type { User } from "@cellwise/contract";
import { createSignal } from "solid-js";
import { api, isApiError } from "../lib/api";
import type { MeChange } from "../lib/api";
import { toAccountKeyboard } from "../lib/sync";
import type { SettingsChange, Sync, SyncStatus } from "../lib/sync";
import { keepLocally } from "./outbox";

export interface AccountSyncHooks {
    /** The signed-in account's id, which its outbox is kept under. */
    readonly account: string;
    /** The session ended on the server. */
    expired(): void;
    /** A write failed for another reason and is waiting in this browser. */
    waiting(): void;
    /** The account changed, such as after a settings save. */
    updated(user: User): void;
}

export interface AccountSync extends Sync {
    setStatus(status: SyncStatus): void;
    /** Sends settings changes that failed earlier. */
    retrySettings(): Promise<void>;
}

export function createAccountSync(hooks: AccountSyncHooks): AccountSync {
    const [status, setStatus] = createSignal<SyncStatus>("saved");
    let inFlight = 0;
    let unsent: MeChange = {};
    let settingsSaves = 0;

    async function send<T>(write: () => Promise<T>, keep: () => void): Promise<T | null> {
        inFlight += 1;
        setStatus("saving");
        try {
            const result = await write();
            inFlight -= 1;
            if (inFlight === 0 && status() === "saving") setStatus("saved");
            return result;
        } catch (err) {
            inFlight -= 1;
            keep();
            setStatus("pending");
            if (isApiError(err) && err.status === 401) hooks.expired();
            else hooks.waiting();
            return null;
        }
    }

    return {
        mode: "account",
        status,
        setStatus,
        async open(exerciseId, at) {
            await send(
                () => api.progress.start(exerciseId),
                () => {
                    keepLocally(hooks.account, { started: { [exerciseId]: at }, done: {} });
                },
            );
        },
        async finish(exerciseId, at) {
            await send(
                () => api.progress.finish(exerciseId),
                () => {
                    keepLocally(hooks.account, {
                        started: {},
                        done: { [exerciseId]: { finishedAt: at } },
                    });
                },
            );
        },
        async saveSettings(change: SettingsChange) {
            const body = {
                ...unsent,
                ...(change.keyboard ? { keyboard: toAccountKeyboard(change.keyboard) } : {}),
                ...(change.name ? { name: change.name } : {}),
            };
            unsent = {};
            const save = ++settingsSaves;
            const user = await send(
                () => api.me.update(body),
                () => {
                    unsent = { ...body, ...unsent };
                },
            );
            // An older save's answer would undo a newer change shown already.
            if (user && save === settingsSaves) hooks.updated(user);
        },
        async retrySettings() {
            if (Object.keys(unsent).length > 0) await this.saveSettings({});
        },
        async pull() {
            try {
                return await api.progress.list();
            } catch (err) {
                setStatus("pending");
                if (isApiError(err) && err.status === 401) hooks.expired();
                else hooks.waiting();
                return null;
            }
        },
    };
}
