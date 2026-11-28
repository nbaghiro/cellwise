// A learner's public profile at /u/<handle>: their name and the badges they've earned, for anyone
// with the link. No email, answers or settings. A handle that isn't public shows not found.
import { useParams } from "@solidjs/router";
import { createResource, For, Match, Show, Switch } from "solid-js";
import { BadgeArt, exerciseBadge } from "../lib/badge";
import { isApiError } from "../lib/api";
import { NotFound } from "../screens/not-found";
import { findExerciseView } from "../state";
import type { ExerciseView } from "../state";
import { ACCOUNT } from "../testids";
import { authApi } from "./auth-api";
import "./account.css";

async function load(handle: string) {
    try {
        return await authApi.profile(handle);
    } catch (err) {
        if (isApiError(err) && err.status === 404) return null;
        throw err;
    }
}

export function PublicProfile() {
    const params = useParams<{ handle: string }>();
    const [profile] = createResource(() => params.handle, load);
    const earned = (): ExerciseView[] =>
        (profile()?.exercises ?? []).flatMap((b) => {
            const view = findExerciseView(b.id);
            return view
                ? [{ ...view, earned: true, state: "complete", finishedAt: b.earnedAt }]
                : [];
        });

    return (
        <Switch>
            <Match when={profile.error as unknown}>
                <div class="page">
                    <h1>Profile</h1>
                    <p class="muted">This profile couldn't load. Try again in a moment.</p>
                </div>
            </Match>
            <Match when={profile() === null}>
                <NotFound />
            </Match>
            <Match when={profile()}>
                {(p) => (
                    <div class="page acct-public" data-testid={ACCOUNT.publicProfile}>
                        <h1>{p().name}</h1>
                        <p class="muted">
                            {earned().length === 1
                                ? "1 exercise badge"
                                : `${String(earned().length)} exercise badges`}{" "}
                            on Cellwise
                        </p>
                        <Show
                            when={earned().length > 0}
                            fallback={<p class="muted">No badges yet.</p>}
                        >
                            <ul class="acct-badges">
                                <For each={earned()}>
                                    {(view) => (
                                        <li>
                                            <BadgeArt subject={exerciseBadge(view)} size={96} />
                                            <span>{view.title}</span>
                                        </li>
                                    )}
                                </For>
                            </ul>
                        </Show>
                    </div>
                )}
            </Match>
        </Switch>
    );
}
