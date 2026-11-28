// The public profile as the API answers it, turned into a catalogue view. Badges are worked out
// from the exercise badges against this app's catalogue, the same way as the learner's own.
import { catalog } from "@cellwise/content";
import type { Catalog } from "@cellwise/content";
import { buildView } from "../state/catalog-view";
import type { LibraryView } from "../state/catalog-view";
import type { Completion, Progress } from "../state/progress-model";

export interface PublicProfileData {
    readonly name: string;
    readonly handle: string;
    readonly view: LibraryView;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

/** Exercise badges from `badges.exercises` as [{ id, earnedAt }]; anything else is skipped. */
export function exerciseBadges(badges: unknown): Record<string, Completion> {
    const list = isRecord(badges) && Array.isArray(badges["exercises"]) ? badges["exercises"] : [];
    const done: Record<string, Completion> = {};
    for (const b of list) {
        if (!isRecord(b)) continue;
        const { id, earnedAt } = b;
        if (typeof id !== "string" || typeof earnedAt !== "string") continue;
        if (!Number.isNaN(Date.parse(earnedAt))) done[id] = { finishedAt: earnedAt };
    }
    return done;
}

export function parsePublicProfile(value: unknown, source: Catalog = catalog()): PublicProfileData {
    if (!isRecord(value)) throw new TypeError("Expected a profile");
    const { name, handle, badges } = value;
    if (typeof handle !== "string") throw new TypeError("Expected a handle");
    const progress: Progress = { started: {}, done: exerciseBadges(badges) };
    return {
        name: typeof name === "string" && name.trim() ? name.trim() : `@${handle}`,
        handle,
        view: buildView(source, progress),
    };
}

export const PublicProfileAnswer = { parse: (value: unknown) => parsePublicProfile(value) };
