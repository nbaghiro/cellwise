import { iconParts } from "@cellwise/brand";
import type { Grid } from "@cellwise/grid";
import { columnName } from "@cellwise/grid/model";
import run, { goalMet, runResult, seconds, splitTargets } from "@cellwise/exercises/formats/run";
import type { RunResult, RunStep } from "@cellwise/exercises/formats/run";
import { createSignal, Index, onCleanup, onMount, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { runsStore } from "../local-store";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";
import "./run.css";

export default function RunView(props: FormatViewProps) {
    // A step mounts its renderer afresh, so its props are read once.
    const { step, sheet } = untrack(() => ({
        step: run.is(props.step)
            ? props.step
            : ({ ...props.step, format: "run", tasks: [], record: "" } satisfies RunStep),
        sheet: props.sheet,
    }));
    const tasks = step.tasks;
    const initial = sheet?.snapshot() ?? null;
    const [best] = createSignal<number | null>(runsStore.load().best[step.record] ?? null);
    const [index, setIndex] = createSignal(0);
    const [splits, setSplits] = createSignal<number[]>([]);
    const [elapsed, setElapsed] = createSignal(0);
    const [started, setStarted] = createSignal(false);
    const [mouse, setMouse] = createSignal(false);
    const [result, setResult] = createSignal<RunResult | null>(null);
    const targets = () => splitTargets(tasks, best());
    let grid: Grid | null = null;
    let wrap: HTMLDivElement | undefined;
    let t0 = 0;
    let lastAt = 0;
    let tick: ReturnType<typeof setInterval> | undefined;

    const stopClock = () => {
        clearInterval(tick);
        tick = undefined;
    };
    onCleanup(stopClock);

    const start = () => {
        if (started() || result()) return;
        t0 = lastAt = performance.now();
        setStarted(true);
        tick = setInterval(() => {
            setElapsed((performance.now() - t0) / 1000);
        }, 100);
    };

    const finish = (all: number[]) => {
        stopClock();
        const total = all.reduce((a, b) => a + b, 0);
        setElapsed(total);
        const outcome = runResult(total, best());
        setResult(outcome);
        if (outcome.kind === "best") {
            runsStore.update((r) => ({ best: { ...r.best, [step.record]: total } }));
        }
        const slowest = all.indexOf(Math.max(...all)) + 1;
        props.session.pass({
            lead: `${String(tasks.length)} tasks in ${seconds(total)}s${mouse() ? "" : ", mouse-free"}.`,
            detail: `Your slowest split was task ${String(slowest)}.`,
        });
    };

    const test = () => {
        if (!started() || result() || !sheet || !grid) return;
        let i = index();
        const all = [...splits()];
        while (i < tasks.length) {
            const task = tasks[i];
            if (!task || !goalMet(task.goal, sheet, grid.selection)) break;
            const now = performance.now();
            all[i] = (now - lastAt) / 1000;
            lastAt = now;
            i++;
        }
        if (i === index()) return;
        setSplits(all);
        setIndex(i);
        if (i >= tasks.length) finish(all);
    };

    const restart = () => {
        stopClock();
        if (sheet && initial) {
            const rows = Math.max(initial.rows ?? 0, 1);
            const cols = Math.max(initial.cols ?? 0, 1);
            sheet.batch(() => {
                for (const page of initial.sheets ?? []) {
                    for (let r = 1; r <= rows; r++) {
                        for (let c = 0; c < cols; c++) {
                            const addr = `${columnName(c)}${String(r)}`;
                            sheet.setInput(page.name, addr, String(page.cells?.[addr] ?? ""));
                            sheet.setFormat(page.name, addr, page.formats?.[addr] ?? {});
                        }
                    }
                }
            });
        }
        grid?.select(step.start ?? initial?.start ?? "A1");
        setIndex(0);
        setSplits([]);
        setElapsed(0);
        setStarted(false);
        setMouse(false);
        setResult(null);
        grid?.focus();
    };

    const onMouse = (e: MouseEvent) => {
        const target = e.target;
        if (!mouse() && !result() && target instanceof Element && target.closest("td"))
            setMouse(true);
    };

    onMount(() => {
        // Capture, so the timer starts before the grid acts on the first key.
        wrap?.addEventListener("keydown", start, true);
        wrap?.addEventListener("mousedown", onMouse, true);
        onCleanup(() => {
            wrap?.removeEventListener("keydown", start, true);
            wrap?.removeEventListener("mousedown", onMouse, true);
        });
        props.session.setPrimary("Restart run");
        const unbind = props.session.bind({
            check: restart,
            hint: (level) => {
                const task = tasks[index()];
                return task
                    ? { level, message: { lead: task.task, detail: task.keys }, cells: [] }
                    : null;
            },
        });
        onCleanup(unbind);
    });

    const question = () => {
        const r = result();
        if (r?.kind === "best")
            return (
                <>
                    <b>New personal best: {seconds(r.total)}s</b>
                    <span class="run-k">
                        {r.faster === null
                            ? "Your first timed run."
                            : `${seconds(r.faster)}s faster than before.`}
                    </span>
                </>
            );
        if (r?.kind === "done")
            return (
                <>
                    <b>Run complete: {seconds(r.total)}s</b>
                    <span class="run-k">{seconds(r.slower)}s off your best.</span>
                </>
            );
        const task = tasks[index()];
        return (
            <>
                <span class="run-n">
                    {index() + 1} of {tasks.length}
                </span>
                <b>{task ? <Rich text={task.task} os={props.os} /> : ""}</b>
                <Show when={!started()}>
                    <span class="run-k">Timer starts on your first key.</span>
                </Show>
            </>
        );
    };

    return (
        <div class="fmt-run" data-testid={FMT.run.root}>
            <div class="run-main">
                <div class="run-head">
                    <div class="run-q" data-testid={FMT.run.question} aria-live="polite">
                        {question()}
                    </div>
                    <div class="run-t" data-testid={FMT.run.timer} role="timer">
                        {seconds(elapsed())}
                    </div>
                    <span
                        class="run-chip"
                        classList={{ bad: mouse() }}
                        data-testid={FMT.run.mouseFree}
                    >
                        <Svg parts={iconParts("mouse-pointer-2")} />
                        {mouse() ? "Mouse used" : "Mouse-free"}
                    </span>
                </div>
                <div class="run-grid" ref={(el) => (wrap = el)}>
                    <Show when={sheet} keyed>
                        {(s) => (
                            <SheetView
                                sheet={s}
                                os={props.os}
                                marks={props.state.marks}
                                {...(step.start ? { start: step.start } : {})}
                                onReady={(g) => {
                                    grid = g;
                                }}
                                onEvent={() => {
                                    test();
                                }}
                            />
                        )}
                    </Show>
                </div>
            </div>
            <aside class="run-side">
                <ol class="run-list" aria-label="Splits">
                    <Index each={tasks}>
                        {(task, k) => {
                            const split = () => splits()[k];
                            const diff = () => {
                                const s = split();
                                const t = targets()?.[k];
                                return s === undefined || t === undefined ? null : s - t;
                            };
                            return (
                                <li
                                    class="run-split"
                                    data-testid={FMT.run.split}
                                    data-step={String(k)}
                                    data-state={
                                        split() !== undefined
                                            ? "done"
                                            : k === index() && !result()
                                              ? "now"
                                              : "todo"
                                    }
                                >
                                    <span class="run-sn">{k + 1}</span>
                                    <span>
                                        <Rich text={task().task} os={props.os} />
                                    </span>
                                    <span class="run-st">
                                        <Show when={split()}>{(s) => `${seconds(s())}s`}</Show>
                                        <Show when={diff()}>
                                            {(d) => (
                                                <i classList={{ fast: d() <= 0, slow: d() > 0 }}>
                                                    {d() > 0 ? "+" : ""}
                                                    {seconds(d())}
                                                </i>
                                            )}
                                        </Show>
                                    </span>
                                </li>
                            );
                        }}
                    </Index>
                </ol>
                <div class="run-best" data-testid={FMT.run.best}>
                    <span>Personal best</span>
                    <b>{best() === null ? "None yet" : `${seconds(best() ?? 0)}s`}</b>
                </div>
            </aside>
        </div>
    );
}
