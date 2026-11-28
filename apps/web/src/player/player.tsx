// The exercise player: the step's kicker, title and task, the format's stage, and the footer with
// feedback, Hint and the main button. It loads the formats and renderers an exercise needs, then
// runs a StepSession from @cellwise/exercises, which holds the rules.
import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import { StepSession } from "@cellwise/exercises";
import type {
    ExerciseDefinition,
    FormatLoader,
    FormatRegistry,
    SessionState,
} from "@cellwise/exercises";
import type { JSX } from "solid-js";
import {
    createMemo,
    createResource,
    createSignal,
    For,
    Index,
    on,
    onCleanup,
    Show,
    untrack,
} from "solid-js";
import { Dynamic } from "solid-js/web";
import { PLAYER } from "../testids";
import { Svg } from "../ui/svg";
import { loadView } from "./format-view";
import type { FormatView, FormatViewProps } from "./format-view";
import { keyboardOs } from "./keyboard";
import { MessageView, Rich } from "./rich";
import { SheetView } from "./sheet-view";
import "./player.css";

export interface PlayerProps {
    readonly exercise: ExerciseDefinition;
    readonly formats: FormatLoader;
    readonly title?: string;
    readonly where?: string;
    /** Opens on this step, counted from 0, as the format harness's ?step= does. */
    readonly startAt?: number;
    /** Shown once every step is done; a short summary when left out. */
    readonly done?: (state: SessionState) => JSX.Element;
    readonly onDone?: (state: SessionState) => void;
}

interface Loaded {
    readonly registry: FormatRegistry;
    readonly views: ReadonlyMap<string, FormatView | null>;
}

export function Player(props: PlayerProps) {
    const [loaded] = createResource(
        () => props.exercise,
        async (exercise): Promise<Loaded> => {
            const ids = [...new Set([exercise.format, ...exercise.steps.map((s) => s.format)])];
            const registry = await props.formats.registry(ids);
            const views = await Promise.all(
                ids.map(async (id) => [id, await loadView(id)] as const),
            );
            return { registry, views: new Map(views) };
        },
    );
    return (
        <Show
            when={loaded()}
            fallback={<div class="player-loading">Loading the exercise</div>}
            keyed
        >
            {(l) => <Run {...props} loaded={l} />}
        </Show>
    );
}

/** A step whose format has a logic file but no renderer yet: its sheet, if it has one. */
function SheetOnly(props: FormatViewProps) {
    return (
        <Show when={props.sheet} keyed>
            {(sheet) => (
                <SheetView
                    sheet={sheet}
                    os={props.os}
                    marks={props.state.marks}
                    {...(props.step.start ? { start: props.step.start } : {})}
                />
            )}
        </Show>
    );
}

const FEEDBACK_ICON: Record<string, IconName> = {
    pass: "circle-check",
    miss: "circle-x",
    hint: "lightbulb",
    live: "scan-eye",
};

/** Counts down from the minutes the exercise's format sets, and stops at 0:00. */
function CaseClock(props: { minutes: number }) {
    const started = Date.now();
    const total = untrack(() => props.minutes) * 60;
    const [left, setLeft] = createSignal(total);
    const timer = setInterval(() => {
        setLeft(Math.max(0, total - Math.floor((Date.now() - started) / 1000)));
    }, 250);
    onCleanup(() => {
        clearInterval(timer);
    });
    return (
        <span
            class="player-clock"
            data-testid={PLAYER.clock}
            data-state={left() < 60 ? "bad" : "ok"}
            role="timer"
            aria-label="Time left"
        >
            <Svg parts={iconParts("timer")} />
            <span>{clock(left())}</span>
        </span>
    );
}

function clock(seconds: number): string {
    return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;
}

function Run(props: PlayerProps & { loaded: Loaded }) {
    const os = keyboardOs();
    // One session per mount: the player remounts Run for a different exercise.
    const exercise = untrack(() => props.exercise);
    const registry = untrack(() => props.loaded.registry);
    const main = registry.get(exercise.format);
    const minutes = main?.clock?.(exercise) ?? null;
    const session = new StepSession(exercise, {
        formats: (id) => registry.get(id),
        hints: main?.hints !== false,
        onDone: (s) => props.onDone?.(s),
    });
    const startAt = untrack(() => props.startAt ?? 0);
    for (let i = 0; i < startAt && i < exercise.steps.length - 1; i++) session.next();
    const [state, setState] = createSignal<SessionState>(session.state, { equals: false });
    const off = session.subscribe((s) => setState(s));
    onCleanup(() => {
        off();
        session.destroy();
    });

    const index = createMemo(() => state().index);
    // A fresh object per step, so the stage remounts even when two steps share a renderer.
    const current = createMemo(on(index, (i) => ({ i, state: session.state })));
    const view = (id: string): FormatView => props.loaded.views.get(id) ?? SheetOnly;
    const icon = () => FEEDBACK_ICON[state().feedback.kind];

    return (
        <div
            class="player"
            data-testid={PLAYER.root}
            data-misses={String(state().misses)}
            data-format={props.exercise.format}
        >
            <header class="player-head">
                <div class="player-title">
                    <span data-testid={PLAYER.title}>{props.title ?? ""}</span>
                    <Show when={props.where}>
                        <span class="player-where" data-testid={PLAYER.where}>
                            {props.where}
                        </span>
                    </Show>
                </div>
                <Show when={minutes}>{(m) => <CaseClock minutes={m()} />}</Show>
                <ol class="player-progress" data-testid={PLAYER.progress} aria-label="Steps">
                    <Index each={props.exercise.steps}>
                        {(step, i) => (
                            <li
                                data-testid={PLAYER.progressStep}
                                data-step={String(i)}
                                data-state={
                                    state().done || i < state().index
                                        ? "done"
                                        : i === state().index
                                          ? "now"
                                          : "todo"
                                }
                                title={step().title}
                            />
                        )}
                    </Index>
                </ol>
            </header>
            <Show
                when={!state().done}
                fallback={
                    props.done?.(state()) ?? (
                        <div class="player-done">
                            <h2>All steps done</h2>
                            <p>
                                {clock(state().seconds)} time, {state().hints}{" "}
                                {state().hints === 1 ? "hint" : "hints"}
                            </p>
                        </div>
                    )
                }
            >
                <div class="player-body" data-layout={state().step.layout ?? "split"}>
                    <section class="player-coach" data-testid={PLAYER.taskHead}>
                        <div class="player-kicker" data-testid={PLAYER.kicker}>
                            {state().step.kicker ?? state().format?.kicker ?? ""}
                        </div>
                        <h2 data-testid={PLAYER.stepTitle}>{state().step.title}</h2>
                        <Show when={state().step.task}>
                            {(task) => (
                                <p class="player-task" data-testid={PLAYER.task}>
                                    <Rich text={task()} os={os} />
                                </p>
                            )}
                        </Show>
                        <Show when={state().step.concept}>
                            {(concept) => (
                                <div class="player-concept" data-testid={PLAYER.howTo}>
                                    <Rich text={concept()} os={os} />
                                </div>
                            )}
                        </Show>
                        <Show when={state().step.keys?.length}>
                            <div class="player-keys" data-testid={PLAYER.keys}>
                                <For each={state().step.keys}>
                                    {([label, keys]) => (
                                        <div>
                                            <span>{label}</span>
                                            <Rich text={keys} os={os} />
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </section>
                    <section class="player-stage" data-testid={PLAYER.stage}>
                        <Show when={current()} keyed>
                            {(c) => (
                                <Show
                                    when={c.state.format}
                                    fallback={
                                        <p class="player-missing">
                                            No format called <code>{c.state.step.format}</code> is
                                            loaded.
                                        </p>
                                    }
                                    keyed
                                >
                                    {(format) => (
                                        <Dynamic
                                            component={view(format.id)}
                                            step={c.state.step}
                                            format={format}
                                            session={session}
                                            state={state()}
                                            sheet={c.state.sheet}
                                            os={os}
                                        />
                                    )}
                                </Show>
                            )}
                        </Show>
                    </section>
                </div>
            </Show>
            <footer class="player-foot" data-state={state().feedback.state}>
                <div
                    class="player-feedback"
                    data-testid={PLAYER.feedback}
                    data-state={state().feedback.state}
                    role="status"
                    aria-live="polite"
                >
                    <Show when={icon()}>{(name) => <Svg parts={iconParts(name())} />}</Show>
                    <Show
                        when={state().feedback.message}
                        fallback={<span class="player-idle">{state().feedback.idle}</span>}
                    >
                        {(message) => <MessageView message={message()} os={os} />}
                    </Show>
                </div>
                <button
                    type="button"
                    class="btn"
                    data-testid={PLAYER.hint}
                    hidden={!state().hintAvailable || state().done}
                    onClick={() => {
                        session.hint();
                    }}
                >
                    <Svg parts={iconParts("lightbulb")} />
                    Hint
                </button>
                <button
                    type="button"
                    class="btn primary"
                    data-testid={PLAYER.primary}
                    disabled={!state().primary.enabled}
                    hidden={state().done}
                    onClick={() => {
                        session.primary();
                    }}
                >
                    {state().primary.label}
                </button>
            </footer>
        </div>
    );
}
