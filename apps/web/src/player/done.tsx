// The completion moment: the postmark stamped at 140px with a burst on a first finish, the time,
// hints and the unit's progress, its badge row, and any unit or course badge the finish completed.
import type { SessionState } from "@cellwise/exercises";
import { For, onCleanup, onMount, Show } from "solid-js";
import { BadgeArt, courseBadge, exerciseBadge, unitBadge } from "../lib/badge";
import type { ExerciseView, FinishResult, UnitView } from "../state";
import { ATTR, BADGE, DONE } from "../testids";

export function formatSeconds(seconds: number): string {
    return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;
}

const BURST_COLOURS = ["--ref1", "--ref2", "--ref3", "--ref4", "--ref5", "--hi"];

/** Confetti from the middle of an element, as the reference's burst() draws it. */
function burst(from: HTMLElement): () => void {
    const r = from.getBoundingClientRect();
    const bits: HTMLElement[] = [];
    for (let i = 0; i < 26; i++) {
        const d = document.createElement("i");
        d.className = "done-burst";
        d.dataset["testid"] = DONE.burst;
        d.setAttribute("aria-hidden", "true");
        const a = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * 120;
        d.style.left = `${String(r.left + r.width / 2)}px`;
        d.style.top = `${String(r.top + r.height / 2)}px`;
        d.style.background = `var(${BURST_COLOURS[i % BURST_COLOURS.length] ?? "--hi"})`;
        d.style.setProperty("--dx", `${String(Math.cos(a) * dist)}px`);
        d.style.setProperty("--dy", `${String(Math.sin(a) * dist - 40)}px`);
        document.body.append(d);
        bits.push(d);
    }
    const timer = setTimeout(() => {
        for (const d of bits) d.remove();
    }, 950);
    return () => {
        clearTimeout(timer);
        for (const d of bits) d.remove();
    };
}

/** One small square per exercise in the unit, filled in its colour once earned. */
export function BadgeRow(props: { unit: UnitView; size?: number }) {
    return (
        <span class="badge-row" data-testid={BADGE.row} style={{ "--bc": props.unit.color }}>
            <For each={props.unit.exercises}>
                {(e: ExerciseView) => (
                    <i
                        data-testid={BADGE.rowItem}
                        {...{
                            [ATTR.exercise]: e.id,
                            [ATTR.state]: e.earned ? "earned" : "not-yet",
                        }}
                        role="img"
                        aria-label={e.title}
                        title={e.title}
                        style={{
                            width: `${String(props.size ?? 22)}px`,
                            height: `${String(props.size ?? 22)}px`,
                        }}
                    />
                )}
            </For>
        </span>
    );
}

export interface DoneProps {
    readonly result: FinishResult;
    readonly state: SessionState;
    /** The exercise and its unit as they are now. */
    readonly exercise: ExerciseView;
    readonly unit: UnitView;
}

export function Done(props: DoneProps) {
    let badge: HTMLDivElement | undefined;
    const fresh = () => props.result.fresh;
    const hints = () => props.state.hints;

    onMount(() => {
        if (!fresh() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let stop: (() => void) | null = null;
        const timer = setTimeout(() => {
            if (badge) stop = burst(badge);
        }, 120);
        onCleanup(() => {
            clearTimeout(timer);
            stop?.();
        });
    });

    return (
        <div class="done" data-testid={DONE.root}>
            <div class="done-badge" data-testid={DONE.badge} ref={(el) => (badge = el)}>
                <BadgeArt subject={exerciseBadge(props.exercise)} size={140} />
            </div>
            <div class="done-kicker mono" data-testid={DONE.kicker}>
                {fresh() ? "Badge earned" : "Done again"}
            </div>
            <h2 data-testid={DONE.title}>{props.exercise.title}</h2>
            <p class="done-note" data-testid={DONE.note}>
                {fresh()
                    ? `This badge is now on your profile.${hints() ? "" : " You didn't need a hint."}`
                    : "You already had this badge. Doing it again keeps it fresh."}
            </p>
            <div class="done-stats">
                <span>
                    <b class="mono" data-testid={DONE.time}>
                        {formatSeconds(props.state.seconds)}
                    </b>{" "}
                    time
                </span>
                <span data-testid={DONE.hints}>
                    <b class="mono">{hints()}</b> {hints() === 1 ? "hint" : "hints"}
                </span>
                <span data-testid={DONE.unitProgress}>
                    <b class="mono">
                        {props.unit.done}/{props.unit.total}
                    </b>{" "}
                    in {props.unit.title}
                </span>
            </div>
            <div class="done-row">
                <BadgeRow unit={props.unit} />
            </div>
            <Show when={props.result.unitEarned}>
                {(u) => (
                    <div class="done-extra" data-testid={DONE.unitBadge}>
                        <BadgeArt subject={unitBadge(u())} size={64} />
                        <div>
                            <b>Unit badge earned: {u().title}</b>
                            <div class="muted">You finished every exercise in this unit.</div>
                        </div>
                    </div>
                )}
            </Show>
            <For each={props.result.coursesEarned}>
                {(c) => (
                    <div
                        class="done-extra"
                        data-testid={DONE.courseBadge}
                        {...{ [ATTR.course]: c.slug }}
                    >
                        <BadgeArt subject={courseBadge(c)} size={64} />
                        <div>
                            <b>Course badge earned: {c.title}</b>
                            <div class="muted">Every unit in this course is complete.</div>
                        </div>
                    </div>
                )}
            </For>
        </div>
    );
}

/** The footer line under the completion: what's next in the unit, or that it's complete. */
export function DoneLine(props: { unit: UnitView; next: ExerciseView | null }) {
    return (
        <div class="msg" data-testid={DONE.next}>
            <Show
                when={props.next}
                fallback={
                    <>
                        <b>{props.unit.title} is complete.</b>{" "}
                        <span>Every badge in this unit is yours.</span>
                    </>
                }
            >
                {(next) => (
                    <>
                        <b>
                            Next in {props.unit.title}: {next().title}
                        </b>{" "}
                        <span>Or pick anything else from the library.</span>
                    </>
                )}
            </Show>
        </div>
    );
}
