// The exercise page at /exercise/:unit/:exercise: layout B in focus mode, with the badge chip,
// the completion moment and Next exercise. Opening records the exercise as started; work inside
// it isn't saved, so a reload starts again at step 1.
import type { SessionState } from "@cellwise/exercises";
import { A, useNavigate, useParams } from "@solidjs/router";
import { createMemo, createResource, For, Show, untrack } from "solid-js";
import { sessionKnown } from "../account/session";
import { ReadOnlyNotice, readOnly } from "../billing";
import { BadgeArt, exerciseBadge } from "../lib/badge";
import { findExerciseView, findUnitView, finishExercise, openExercise } from "../state";
import type { ExerciseView } from "../state";
import { NotFound } from "../screens/not-found";
import { PLAYER } from "../testids";
import { useTitle } from "../shell/title";
import { Done, DoneLine } from "./done";
import { FORMATS } from "./loader";
import { Player } from "./player";
import type { PlayerFinish } from "./player";
import "./exercise.css";

export default function ExercisePage() {
    const params = useParams<{ unit: string; exercise: string }>();
    const id = () => `${params.unit}/${params.exercise}`;
    return (
        <Show
            when={findExerciseView(id())?.id}
            keyed
            fallback={<ExerciseNotFound unit={params.unit} exercise={params.exercise} />}
        >
            {(found) => <Exercise id={found} />}
        </Show>
    );
}

function ExerciseNotFound(props: { unit: string; exercise: string }) {
    const unit = () => findUnitView(props.unit);
    return (
        <NotFound
            detail={
                unit()
                    ? `${unit()?.title ?? ""} has no exercise called "${props.exercise}".`
                    : `There's no exercise called "${props.exercise}".`
            }
            parent={
                unit()
                    ? { href: `/unit/${props.unit}`, label: unit()?.title ?? "" }
                    : { href: "/", label: "Library" }
            }
        />
    );
}

const isPhone = () => window.matchMedia("(max-width: 640px)").matches;

function Exercise(props: { id: string }) {
    const navigate = useNavigate();
    const id = untrack(() => props.id);
    const view = (): ExerciseView | undefined => findExerciseView(id);
    const first = untrack(view);
    const [format] = createResource(
        () => first?.format,
        (f) => FORMATS.load(f),
    );
    const desktopOnly = () => !!format()?.desktopOnly && isPhone();
    useTitle(() => view()?.title);

    const finish = (state: SessionState): PlayerFinish => {
        const result = finishExercise(id);
        const ex = () => view() ?? result.exercise;
        const unit = () => findUnitView(ex()?.unitSlug ?? "");
        // As the reference picks it: the first exercise in the unit's order that isn't done.
        const next = untrack(unit)?.exercises.find((e) => !e.earned) ?? null;
        return {
            body: () => (
                <Show when={ex()} keyed>
                    {(e) => (
                        <Show when={unit()} keyed>
                            {(u) => <Done result={result} state={state} exercise={e} unit={u} />}
                        </Show>
                    )}
                </Show>
            ),
            line: () => (
                <Show when={unit()} keyed>
                    {(u) => <DoneLine unit={u} next={next} />}
                </Show>
            ),
            icon: next ? "arrow-right" : "award",
            button: next ? "Next exercise" : "Back to the unit",
            onButton: () => {
                navigate(next ? `/exercise/${next.id}` : `/unit/${ex()?.unitSlug ?? ""}`);
            },
        };
    };

    // A Pro exercise the plan doesn't open plays read-only. It's decided once the session is
    // known and kept for this visit, so a session ending mid-exercise doesn't lose the work.
    const locked = createMemo<boolean | null>((prev) => {
        if (prev !== null) return prev;
        return sessionKnown() ? !!first && readOnly(first.access) : null;
    }, null);

    return (
        <div class="exercise-page">
            <Show when={!format.loading && first} keyed>
                {(ex) => (
                    <Show when={!desktopOnly()} fallback={<DesktopOnly exercise={ex} />}>
                        <Show when={locked() !== null}>
                            <>
                                <Show when={!locked()}>
                                    <Opened id={id} />
                                </Show>
                                <Player
                                    exercise={ex.entry}
                                    formats={FORMATS}
                                    title={ex.title}
                                    where={`${ex.unitTitle}, exercise ${String(ex.n)}`}
                                    page={{
                                        closeHref: `/unit/${ex.unitSlug}`,
                                        chip: () => <BadgeChip view={view() ?? ex} />,
                                        finish,
                                        ...(locked()
                                            ? {
                                                  readOnly: () => (
                                                      <ReadOnlyNotice finished={!!view()?.earned} />
                                                  ),
                                              }
                                            : {}),
                                    }}
                                />
                            </>
                        </Show>
                    </Show>
                )}
            </Show>
        </div>
    );
}

/** Records the open once the player is shown. */
function Opened(props: { id: string }) {
    openExercise(untrack(() => props.id));
    return null;
}

function BadgeChip(props: { view: ExerciseView }) {
    return (
        <span class="player-chip" data-testid={PLAYER.badgeChip}>
            <BadgeArt subject={exerciseBadge(props.view)} size={26} />
            <span>{props.view.earned ? "Badge earned" : "Finish to earn this badge"}</span>
        </span>
    );
}

/** On a phone, formats that need a keyboard explain themselves and offer the unit's others. */
function DesktopOnly(props: { exercise: ExerciseView }) {
    const unit = () => findUnitView(props.exercise.unitSlug);
    const others = () =>
        (unit()?.exercises ?? []).filter((e) => e.id !== props.exercise.id).slice(0, 6);
    return (
        <div class="page exercise-desktop" data-testid={PLAYER.desktopOnly}>
            <h1>{props.exercise.title}</h1>
            <p class="muted">
                This exercise needs a computer with a keyboard. Open it there, or try another
                exercise from {props.exercise.unitTitle} on this phone.
            </p>
            <ul class="exercise-desktop-list">
                <For each={others()}>
                    {(e) => (
                        <li>
                            <A href={`/exercise/${e.id}`}>{e.title}</A>
                        </li>
                    )}
                </For>
            </ul>
            <p>
                <A href={`/unit/${props.exercise.unitSlug}`}>Back to {props.exercise.unitTitle}</A>
            </p>
        </div>
    );
}
