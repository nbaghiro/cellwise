// The exercise player: the step's kicker, title and task, the format's stage, and the footer with
// feedback, Hint and the main button. It loads the formats and renderers an exercise needs, then
// runs a StepSession from @cellwise/exercises, which holds the rules. With `page` it plays layout B
// for the exercise page: the task above the sheet, the how-to beside it, the step strip, live
// status in the footer, Start over and Reset this step.
import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import { StepSession } from "@cellwise/exercises";
import type {
    CellMark,
    ExerciseDefinition,
    ExerciseSheet,
    FormatLoader,
    FormatRegistry,
    Message,
    Os,
    SessionState,
} from "@cellwise/exercises";
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import {
    createEffect,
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
import { keyboard } from "../state";
import { PLAYER } from "../testids";
import { Svg } from "../ui/svg";
import { FooterMenu } from "./footer-menu";
import { loadView } from "./format-view";
import { LoadFailed } from "./load-failed";
import type { FormatView, FormatViewProps } from "./format-view";
import { MessageView, Rich } from "./rich";
import { restoreSheet } from "./restore";
import { SheetView } from "./sheet-view";
import { StepStrip } from "./step-strip";
import "./player.css";

/** What the footer and stage show once every step is done, on the exercise page. */
export interface PlayerFinish {
    readonly body: () => JSX.Element;
    readonly line: () => JSX.Element;
    readonly icon: IconName;
    readonly button: string;
    readonly onButton: () => void;
}

/** The exercise page's parts around the player (layout B). */
export interface PlayerPage {
    /** The close button's link, the exercise's unit. */
    readonly closeHref: string;
    /** Where a failed load offers to go instead. */
    readonly back?: { readonly href: string; readonly label: string };
    /** The badge chip in the header. */
    readonly chip: () => JSX.Element;
    /** Called once when the last step is done; records the finish and says what to show. */
    readonly finish: (state: SessionState) => PlayerFinish;
    /** Shows the exercise read-only, with this notice above the task: no edits and no checks. */
    readonly readOnly?: () => JSX.Element;
}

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
    /** Plays layout B with the exercise page's header, strip, footer menu and finish. */
    readonly page?: PlayerPage;
}

interface Loaded {
    readonly registry: FormatRegistry;
    readonly views: ReadonlyMap<string, FormatView | null>;
}

export function Player(props: PlayerProps) {
    // A format that doesn't arrive, such as when the connection drops or the page is left
    // mid-load, ends in a message rather than an uncaught error.
    const [failed, setFailed] = createSignal(false);
    const [loaded, { refetch }] = createResource(
        () => props.exercise,
        async (exercise): Promise<Loaded | null> => {
            const ids = [...new Set([exercise.format, ...exercise.steps.map((s) => s.format)])];
            try {
                const registry = await props.formats.registry(ids);
                const views = await Promise.all(
                    ids.map(async (id) => [id, await loadView(id)] as const),
                );
                return { registry, views: new Map(views) };
            } catch {
                setFailed(true);
                return null;
            }
        },
    );
    // Start over mounts a fresh run: step 1, the starting sheet, no hints and the timer at 0:00.
    const [run, setRun] = createSignal(0);
    const runs = createMemo(() => {
        const l = loaded();
        return l ? { l, n: run() } : null;
    });
    return (
        <Show
            when={runs()}
            fallback={
                failed() ? (
                    <LoadFailed
                        retry={() => {
                            setFailed(false);
                            const again = refetch();
                            if (again instanceof Promise) again.catch(() => undefined);
                        }}
                        back={props.page?.back}
                    />
                ) : (
                    <Loading />
                )
            }
            keyed
        >
            {(r) => <Run {...props} loaded={r.l} restart={() => setRun(r.n + 1)} />}
        </Show>
    );
}

/** Shown while an exercise or its formats load. */
export function Loading() {
    return (
        <div class="player-loading" data-testid={PLAYER.loading} aria-busy="true">
            Loading the exercise
        </div>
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

function clock(seconds: number): string {
    return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Ticks every quarter second, from when it mounts. */
function useSeconds(): () => number {
    const started = Date.now();
    const [seconds, setSeconds] = createSignal(0);
    const timer = setInterval(() => {
        setSeconds(Math.floor((Date.now() - started) / 1000));
    }, 250);
    onCleanup(() => {
        clearInterval(timer);
    });
    return seconds;
}

/** Counts down from the minutes the exercise's format sets, and stops at 0:00. */
function CaseClock(props: { minutes: number }) {
    const total = untrack(() => props.minutes) * 60;
    const seconds = useSeconds();
    const left = () => Math.max(0, total - seconds());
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

/** Time spent on the exercise so far, stopped once it's done. */
function ElapsedClock(props: { stopped: boolean }) {
    const seconds = useSeconds();
    const [frozen, setFrozen] = createSignal<number | null>(null);
    createEffect(() => {
        if (props.stopped && untrack(frozen) === null) setFrozen(untrack(seconds));
    });
    return (
        <span
            class="player-clock player-elapsed"
            data-testid={PLAYER.clock}
            role="timer"
            aria-label="Time on this exercise"
        >
            <Svg parts={iconParts("timer")} />
            <span>{clock(frozen() ?? seconds())}</span>
        </span>
    );
}

const GUARDED_EVENTS = [
    "keydown",
    "beforeinput",
    "paste",
    "cut",
    "drop",
    "dblclick",
    "click",
] as const;
/** Buttons and fields inside a format, such as the ribbon or a choice; grid cells stay selectable. */
const CONTROLS =
    "button, input, select, textarea, [role='button'], [role='option'], [role='radio']";
const NAV_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Tab",
    "Home",
    "End",
    "PageUp",
    "PageDown",
    "Shift",
    "Control",
    "Alt",
    "Meta",
    "Escape",
]);
const EDIT_KEY = (event: KeyboardEvent): boolean =>
    !NAV_KEYS.has(event.key) && !((event.metaKey || event.ctrlKey) && event.key === "c");

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Run(props: PlayerProps & { loaded: Loaded; restart: () => void }) {
    const os = keyboard;
    // One session per mount: the player remounts Run for a different exercise or a fresh start.
    const exercise = untrack(() => props.exercise);
    const registry = untrack(() => props.loaded.registry);
    const page = untrack(() => props.page);
    const main = registry.get(exercise.format);
    const minutes = main?.clock?.(exercise) ?? null;
    const [finish, setFinish] = createSignal<PlayerFinish | null>(null);
    const session = new StepSession(exercise, {
        formats: (id) => registry.get(id),
        hints: main?.hints !== false,
        onDone: (s) => props.onDone?.(s),
    });
    const startAt = untrack(() => props.startAt ?? 0);
    for (let i = 0; i < startAt && i < exercise.steps.length - 1; i++) session.next();
    // Read-only can't move past a step, so it opens on the first checked step with a sheet.
    if (page?.readOnly)
        while (
            !(session.state.sheet && session.state.format?.checked) &&
            session.state.index < exercise.steps.length - 1
        )
            session.next();
    const [state, setState] = createSignal<SessionState>(session.state, { equals: false });
    const locked = !!page?.readOnly;
    const off = session.subscribe((s) => {
        if (s.done && page && !locked && !untrack(finish)) setFinish(page.finish(s));
        setState(s);
    });
    onCleanup(() => {
        off();
        session.destroy();
    });

    const index = createMemo(() => state().index);
    // Reset this step remounts the stage on the step's starting sheet.
    const [resets, setResets] = createSignal(0);
    // A fresh object per step, so the stage remounts even when two steps share a renderer.
    const current = createMemo(
        on([index, resets], ([i]) => ({ i, state: session.state, start: snapshot() })),
    );
    function snapshot(): ExerciseSheet | null {
        return page ? (session.state.sheet?.clone() ?? null) : null;
    }
    const view = (id: string): FormatView => props.loaded.views.get(id) ?? SheetOnly;

    // Layout B says what the checker sees before the first edit, and hides Check on live steps.
    const liveStep = createMemo(() => {
        const s = state();
        return (
            !!page &&
            !!s.format?.checked &&
            s.format.live &&
            !!s.step.checks?.length &&
            s.sheet !== null
        );
    });
    const status = createMemo(
        on([index, resets], (): Message | null => {
            if (!untrack(liveStep)) return null;
            const outcome = session.runChecks();
            return outcome && !outcome.ok ? (outcome.first?.message ?? null) : null;
        }),
    );
    const showStatus = () => !state().passed && state().feedback.kind === "idle" && !!status();
    const hasHowTo = () => !!state().step.concept || !!state().step.keys?.length;
    const feedbackState = () => (showStatus() ? "live" : state().feedback.state);
    const icon = (): IconName | undefined =>
        finish()?.icon ?? (showStatus() ? "scan-eye" : FEEDBACK_ICON[state().feedback.kind]);

    // Target cells stay outlined until the step passes or the checker marks them.
    const marks = createMemo((): Readonly<Record<string, CellMark>> => {
        const s = state();
        if (!page || s.passed || !s.step.cells?.length) return s.marks;
        const out: Record<string, CellMark> = { ...s.marks };
        for (const cell of s.step.cells) out[cell] ??= "target";
        return out;
    });
    const viewState = createMemo((): SessionState =>
        page ? { ...state(), marks: marks() } : state(),
    );

    let stageEl: HTMLElement | undefined;

    // A miss shakes the sheet, as the reference's plshake does.
    createEffect(
        on(
            () => state().misses,
            (misses, prev) => {
                if (!page || prev === undefined || misses <= prev || !stageEl || reducedMotion())
                    return;
                for (const el of stageEl.querySelectorAll<HTMLElement>(".sheet-view")) {
                    el.classList.remove("player-shake");
                    requestAnimationFrame(() => {
                        el.classList.add("player-shake");
                    });
                }
            },
        ),
    );

    // Focus goes to the step's own control, or its sheet, without scrolling the page. It never
    // takes focus from a control the learner moved to, other than the footer's buttons.
    let footEl: HTMLElement | undefined;
    const focusStage = () => {
        if (!page || !stageEl) return;
        const active = document.activeElement;
        const free =
            !active ||
            active === document.body ||
            !active.isConnected ||
            active.matches(".screen, h1") ||
            !!footEl?.contains(active);
        if (!free || stageEl.contains(active)) return;
        const target = stageEl.querySelector<HTMLElement>(
            '[data-autofocus], [data-testid="grid-body"]',
        );
        target?.focus({ preventScroll: true });
    };
    createEffect(
        on(current, () => {
            setTimeout(focusStage, 30);
        }),
    );

    // Read-only: the sheet can be selected and moved around, but nothing reaches it that edits.
    const guard = (event: Event) => {
        if (!locked || !(event.target instanceof Element)) return;
        if (event instanceof KeyboardEvent && !EDIT_KEY(event)) return;
        if (event.type === "click" && !event.target.closest(CONTROLS)) return;
        event.preventDefault();
        event.stopPropagation();
    };
    const guarded = (el: HTMLElement) => {
        for (const type of GUARDED_EVENTS) el.addEventListener(type, guard, { capture: true });
    };

    const resetStep = () => {
        const c = current();
        const sheet = session.state.sheet;
        if (!c.start || !sheet || session.state.passed) return;
        restoreSheet(sheet, c.start);
        for (const cell of Object.keys(session.state.marks)) session.mark(cell, null);
        session.note(null);
        setResets(resets() + 1);
    };

    const stage = () => (
        <Show when={current()} keyed>
            {(c) => (
                <Show
                    when={c.state.format}
                    fallback={
                        <p class="player-missing">
                            No format called <code>{c.state.step.format}</code> is loaded.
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
                            state={viewState()}
                            sheet={c.state.sheet}
                            os={os()}
                        />
                    )}
                </Show>
            )}
        </Show>
    );

    const coach = () => (
        <section class="player-coach" data-testid={PLAYER.taskHead}>
            <div class="player-kicker" data-testid={PLAYER.kicker}>
                {state().step.kicker ?? state().format?.kicker ?? ""}
            </div>
            <h2 data-testid={PLAYER.stepTitle}>{state().step.title}</h2>
            <Show when={state().step.task}>
                {(task) => (
                    <p class="player-task" data-testid={PLAYER.task}>
                        <Rich text={task()} os={os()} />
                    </p>
                )}
            </Show>
            <Show when={state().step.concept}>
                {(concept) => (
                    <div class="player-concept" data-testid={PLAYER.howTo}>
                        <Rich text={concept()} os={os()} />
                    </div>
                )}
            </Show>
            <Show when={state().step.keys?.length}>
                <KeyList state={state()} os={os()} />
            </Show>
        </section>
    );

    const pageBody = () => (
        <section
            class="player-stage player-b"
            data-testid={PLAYER.stage}
            ref={(el) => (stageEl = el)}
        >
            <div class="player-b-head" data-testid={PLAYER.taskHead}>
                <Show
                    when={exercise.steps.length > 1}
                    fallback={
                        <div class="player-step mono" data-testid={PLAYER.stepLabel}>
                            Step {state().index + 1} of {state().total}
                        </div>
                    }
                >
                    <StepStrip
                        titles={exercise.steps.map((s) => s.title)}
                        index={state().index}
                        done={state().done}
                    />
                </Show>
                <Show when={page?.readOnly}>{(notice) => notice()()}</Show>
                <h2 data-testid={PLAYER.stepTitle}>{state().step.title}</h2>
                <Show when={state().step.task}>
                    {(task) => (
                        <p class="player-task" data-testid={PLAYER.task}>
                            <Rich text={task()} os={os()} />
                        </p>
                    )}
                </Show>
            </div>
            <div class="player-b-row" data-how={hasHowTo() ? "on" : "off"}>
                <div class="player-b-main" ref={guarded} data-read-only={locked ? "on" : "off"}>
                    {stage()}
                </div>
                <Show when={hasHowTo()}>
                    <aside class="player-b-how" data-testid={PLAYER.howTo}>
                        <h3>
                            <Svg parts={iconParts("book-open")} />
                            How to do it
                        </h3>
                        <Show when={state().step.concept}>
                            {(concept) => (
                                <p>
                                    <Rich text={concept()} os={os()} />
                                </p>
                            )}
                        </Show>
                        <Show when={state().step.keys?.length}>
                            <KeyList state={state()} os={os()} stacked />
                        </Show>
                    </aside>
                </Show>
            </div>
        </section>
    );

    const fallbackDone = () =>
        props.done?.(state()) ?? (
            <div class="player-done">
                <h2>All steps done</h2>
                <p>
                    {clock(state().seconds)} time, {state().hints}{" "}
                    {state().hints === 1 ? "hint" : "hints"}
                </p>
            </div>
        );

    return (
        <div
            class="player"
            classList={{ "player-page": !!page }}
            data-testid={PLAYER.root}
            data-misses={String(state().misses)}
            data-format={props.exercise.format}
        >
            <header class="player-head">
                <Show when={page}>
                    {(p) => (
                        <A
                            class="player-close"
                            href={p().closeHref}
                            data-testid={PLAYER.close}
                            aria-label="Close the exercise"
                        >
                            <Svg parts={iconParts("x")} />
                        </A>
                    )}
                </Show>
                <div class="player-title">
                    <Dynamic component={page ? "h1" : "span"} data-testid={PLAYER.title}>
                        {props.title ?? ""}
                    </Dynamic>
                    <Show when={props.where}>
                        <span class="player-where" data-testid={PLAYER.where}>
                            {props.where}
                        </span>
                    </Show>
                </div>
                <Show
                    when={minutes}
                    fallback={
                        <Show when={page}>
                            <ElapsedClock stopped={state().done} />
                        </Show>
                    }
                >
                    {(m) => <CaseClock minutes={m()} />}
                </Show>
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
                <Show when={page}>{(p) => p().chip()}</Show>
            </header>
            <Show
                when={!state().done}
                fallback={
                    <Show when={finish()} fallback={fallbackDone()} keyed>
                        {(f) => (
                            <section class="player-stage player-finish" data-testid={PLAYER.stage}>
                                {f.body()}
                            </section>
                        )}
                    </Show>
                }
            >
                <Show
                    when={page}
                    fallback={
                        <div class="player-body" data-layout={state().step.layout ?? "split"}>
                            {coach()}
                            <section class="player-stage" data-testid={PLAYER.stage}>
                                {stage()}
                            </section>
                        </div>
                    }
                >
                    <div class="player-body" data-layout="b">
                        {pageBody()}
                    </div>
                </Show>
            </Show>
            <footer
                class="player-foot"
                ref={(el) => (footEl = el)}
                data-testid={PLAYER.footer}
                data-state={finish() ? "ok" : feedbackState()}
            >
                <div
                    class="player-feedback"
                    data-testid={PLAYER.feedback}
                    data-state={finish() ? "ok" : feedbackState()}
                    role="status"
                    aria-live="polite"
                >
                    <Show when={icon()}>{(name) => <Svg parts={iconParts(name())} />}</Show>
                    <Show
                        when={finish()}
                        fallback={
                            <Show
                                when={state().feedback.message ?? (showStatus() ? status() : null)}
                                fallback={<span class="player-idle">{state().feedback.idle}</span>}
                            >
                                {(message) => <MessageView message={message()} os={os()} />}
                            </Show>
                        }
                        keyed
                    >
                        {(f) => f.line()}
                    </Show>
                </div>
                <Show when={page && !locked && !state().done}>
                    <FooterMenu
                        canReset={!!current().start && !state().passed}
                        onReset={resetStep}
                        onStartOver={props.restart}
                    />
                </Show>
                <button
                    type="button"
                    class="btn"
                    data-testid={PLAYER.hint}
                    hidden={locked || !state().hintAvailable || state().done}
                    onMouseDown={(e) => {
                        // A click keeps focus where the learner was working: in the sheet or the
                        // answer box. Keyboard users still reach the button with Tab.
                        e.preventDefault();
                    }}
                    onClick={() => {
                        session.hint();
                    }}
                >
                    <Svg parts={iconParts("lightbulb")} />
                    Hint
                </button>
                <Show
                    when={finish()}
                    fallback={
                        <Show when={!locked}>
                            <button
                                type="button"
                                class="btn primary"
                                data-testid={PLAYER.primary}
                                disabled={!state().primary.enabled}
                                hidden={state().done || (liveStep() && !state().passed)}
                                onClick={() => {
                                    session.primary();
                                }}
                            >
                                {state().primary.label}
                            </button>
                        </Show>
                    }
                    keyed
                >
                    {(f) => (
                        <button
                            type="button"
                            class="btn primary"
                            data-testid={PLAYER.primary}
                            onClick={() => {
                                f.onButton();
                            }}
                        >
                            {f.button}
                        </button>
                    )}
                </Show>
            </footer>
        </div>
    );
}

/** The step's key combos: label then keys in the harness, keys then label in layout B. */
function KeyList(props: { state: SessionState; os: Os; stacked?: boolean }) {
    return (
        <div class="player-keys" classList={{ stacked: !!props.stacked }} data-testid={PLAYER.keys}>
            <For each={props.state.step.keys}>
                {([label, keys]) => (
                    <Show
                        when={props.stacked}
                        fallback={
                            <div>
                                <span>{label}</span>
                                <Rich text={keys} os={props.os} />
                            </div>
                        }
                    >
                        <div>
                            <Rich text={keys} os={props.os} />
                            <em>{label}</em>
                        </div>
                    </Show>
                )}
            </For>
        </div>
    );
}
