// The exercise page at /exercise/:unit/:exercise: layout B in focus mode, with the badge chip,
// the completion moment and Next exercise. The body comes from the API: the whole exercise when the
// plan opens it, otherwise the read-only preview. Opening records the exercise as started; work
// inside it isn't saved, so a reload starts again at step 1.
import type { ExerciseDefinition, SessionState } from "@cellwise/exercises";
import { A, useNavigate, useParams } from "@solidjs/router";
import { createMemo, createResource, For, Match, Show, Switch, untrack } from "solid-js";
import { sessionKnown } from "../account/session";
import { ReadOnlyNotice, readOnly } from "../billing";
import { track } from "../lib/analytics";
import { api, isApiError } from "../lib/api";
import { BadgeArt, exerciseBadge, RetiredBadge } from "../lib/badge";
import { findExerciseView, findUnitView, finishExercise, library, openExercise } from "../state";
import type { ExerciseView } from "../state";
import { NotFound } from "../screens/not-found";
import { PLAYER } from "../testids";
import { Done, DoneLine } from "./done";
import { LoadFailed } from "./load-failed";
import { FORMATS } from "./loader";
import { Loading, Player } from "./player";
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
    const retired = () =>
        library().retired.find((r) => r.id === `${props.unit}/${props.exercise}`) ?? null;
    return (
        <Show
            when={unit() && retired() ? { u: unit(), r: retired() } : null}
            keyed
            fallback={<NotFoundExercise unit={props.unit} exercise={props.exercise} />}
        >
            {(found) => (
                <Show when={found.u && found.r ? { u: found.u, r: found.r } : null} keyed>
                    {(hit) => (
                        <NotFound
                            heading="This exercise was retired"
                            detail={`It left ${hit.u.title} when the catalogue changed. The badge you earned stays yours.`}
                            parent={{ href: `/unit/${props.unit}`, label: hit.u.title }}
                        >
                            <p>
                                <RetiredBadge
                                    unit={hit.u}
                                    finishedAt={hit.r.finishedAt}
                                    size={72}
                                />
                            </p>
                        </NotFound>
                    )}
                </Show>
            )}
        </Show>
    );
}

function NotFoundExercise(props: { unit: string; exercise: string }) {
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

interface Body {
    readonly definition: ExerciseDefinition;
    /** The preview: no edits, no checks, and the upgrade notice. */
    readonly readOnly: boolean;
}

/**
 * The whole exercise, or the preview when the plan doesn't open it. A Pro exercise is asked for
 * whole unless the plan is known to be Free; the server has the last word.
 */
async function loadBody(id: string, locked: boolean): Promise<Body> {
    if (!locked) {
        try {
            return { definition: await api.exercises.get(id), readOnly: false };
        } catch (err) {
            if (!isApiError(err) || err.code !== "plan_required") throw err;
        }
    }
    return { definition: await api.exercises.preview(id), readOnly: true };
}

function Exercise(props: { id: string }) {
    const navigate = useNavigate();
    const id = untrack(() => props.id);
    const view = (): ExerciseView | undefined => findExerciseView(id);
    const first = untrack(view);
    const [format] = createResource(
        () => first?.format,
        (f) => FORMATS.load(f).catch(() => null),
    );
    const desktopOnly = () => !!format()?.desktopOnly && isPhone();

    const finish = (state: SessionState): PlayerFinish => {
        const result = finishExercise(id);
        track("exercise_finished", id);
        if (result.unitEarned) track("unit_badge_earned", id);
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
    // known and kept for this visit: when the session ends mid-exercise the page stays under the
    // gate's sign-in prompt, and the body isn't reloaded as read-only underneath it.
    const locked = createMemo<boolean | null>((prev) => {
        if (prev !== null) return prev;
        return sessionKnown() ? !!first && readOnly(first.access) : null;
    }, null);
    const [body, { refetch }] = createResource(
        () => {
            const l = locked();
            return l === null ? false : { locked: l };
        },
        (source) => loadBody(id, source.locked),
    );
    const loadedBody = (): Body | undefined => (body.state === "ready" ? body() : undefined);
    const back = () =>
        first ? { href: `/unit/${first.unitSlug}`, label: first.unitTitle } : undefined;

    return (
        <div class="exercise-page">
            <Show when={first} keyed>
                {(ex) => (
                    <Show when={!desktopOnly()} fallback={<DesktopOnly exercise={ex} />}>
                        <Switch fallback={<Loading />}>
                            <Match when={body.state === "errored"}>
                                <LoadFailed
                                    retry={() => {
                                        const again = refetch();
                                        if (again instanceof Promise) again.catch(() => undefined);
                                    }}
                                    back={back()}
                                />
                            </Match>
                            <Match when={!format.loading && loadedBody()} keyed>
                                {(b) => (
                                    <>
                                        <Show when={!b.readOnly}>
                                            <Opened id={id} />
                                        </Show>
                                        <Player
                                            exercise={b.definition}
                                            formats={FORMATS}
                                            title={ex.title}
                                            where={`${ex.unitTitle}, exercise ${String(ex.n)}`}
                                            page={{
                                                closeHref: `/unit/${ex.unitSlug}`,
                                                back: {
                                                    href: `/unit/${ex.unitSlug}`,
                                                    label: ex.unitTitle,
                                                },
                                                chip: () => <BadgeChip view={view() ?? ex} />,
                                                finish,
                                                ...(b.readOnly
                                                    ? {
                                                          readOnly: () => (
                                                              <ReadOnlyNotice
                                                                  finished={!!view()?.earned}
                                                              />
                                                          ),
                                                      }
                                                    : {}),
                                            }}
                                        />
                                    </>
                                )}
                            </Match>
                        </Switch>
                    </Show>
                )}
            </Show>
        </div>
    );
}

/** Records the open once the player is shown. */
function Opened(props: { id: string }) {
    openExercise(untrack(() => props.id));
    track(
        "exercise_started",
        untrack(() => props.id),
    );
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
