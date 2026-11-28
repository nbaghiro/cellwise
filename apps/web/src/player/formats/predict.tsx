// Predict: a read-only sheet, the question, and numbered options or a number box. Check reveals the
// answer in the sheet cell by cell, right or wrong.
import predict, { applyPredict, judgePredict } from "@cellwise/exercises/formats/predict";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Grid } from "@cellwise/grid";
import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { FMT } from "../../testids";
import type { FormatViewProps } from "../format-view";
import { listenNumberKeys } from "../learn/keys";
import "../learn/learn.css";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";

const REVEAL_GAP = 220;

function Predict(props: FormatViewProps & { step: PredictStep }) {
    const [pick, setPick] = createSignal<number | null>(null);
    const [answered, setAnswered] = createSignal(false);
    let input: HTMLInputElement | undefined;
    let grid: Grid | null = null;
    const timers: number[] = [];
    onCleanup(() => {
        for (const t of timers) clearTimeout(t);
    });

    const choose = (i: number) => {
        if (!answered()) setPick(i);
    };

    const reveal = () => {
        const sheet = props.sheet;
        const cells = props.step.reveal ?? [];
        cells.forEach(([cell, raw], k) => {
            timers.push(
                window.setTimeout(() => {
                    if (sheet) {
                        const { sheet: on, addrs } = sheet.resolve(cell);
                        sheet.setInput(on, addrs[0] ?? cell, raw);
                    }
                    grid?.flash(cell);
                    props.session.mark(cell, "ok");
                }, REVEAL_GAP * k),
            );
        });
        if (props.step.showFormulas)
            timers.push(
                window.setTimeout(
                    () => grid?.setShowFormulas(true),
                    REVEAL_GAP * cells.length + 300,
                ),
            );
    };

    onMount(() => {
        const off = listenNumberKeys(props.step.options?.length ?? 0, (i) => {
            if (!answered()) setPick(i);
        });
        onCleanup(off);
        props.session.bind({
            check: () => {
                if (answered()) {
                    props.session.next();
                    return;
                }
                const verdict = judgePredict(
                    props.step,
                    props.step.options ? { pick: pick() } : { typed: input?.value ?? "" },
                );
                if (verdict.kind !== "need") {
                    setAnswered(true);
                    reveal();
                }
                applyPredict(props.session, verdict);
            },
        });
        input?.focus();
    });

    const optionState = (i: number) => {
        if (answered()) {
            if (i === props.step.answer) return "right";
            if (i === pick()) return "wrong";
            return undefined;
        }
        return i === pick() ? "on" : undefined;
    };

    return (
        <div class="lf-predict" data-testid={FMT.predict.root}>
            <Show when={props.sheet} keyed>
                {(sheet) => (
                    <SheetView
                        sheet={sheet}
                        os={props.os}
                        marks={props.state.marks}
                        readOnly
                        {...(props.step.start ? { start: props.step.start } : {})}
                        onReady={(g) => (grid = g)}
                    />
                )}
            </Show>
            <div class="lf-card lf-q">
                <h3 data-testid={FMT.predict.question}>
                    <Rich text={props.step.question} os={props.os} />
                </h3>
                <Show
                    when={props.step.options}
                    fallback={
                        <div class="lf-row">
                            <input
                                class="lf-input"
                                data-testid={FMT.predict.input}
                                ref={(el) => (input = el)}
                                placeholder="Type a number"
                                inputmode="decimal"
                                aria-label="Your answer"
                                disabled={answered()}
                                onKeyDown={(e) => {
                                    if (e.key !== "Enter") return;
                                    e.preventDefault();
                                    props.session.primary();
                                }}
                            />
                            <span class="lf-muted">Press Enter to check.</span>
                        </div>
                    }
                >
                    {(options) => (
                        <div class="lf-opts" role="radiogroup" aria-label="Answers">
                            <For each={options()}>
                                {(option, i) => (
                                    <button
                                        type="button"
                                        class="lf-opt"
                                        role="radio"
                                        aria-checked={pick() === i()}
                                        data-testid={FMT.predict.option}
                                        data-option={String(i())}
                                        data-state={optionState(i())}
                                        disabled={answered()}
                                        onClick={() => {
                                            choose(i());
                                        }}
                                    >
                                        <span class="lf-kbd">{i() + 1}</span>
                                        <span class="lf-mono">{option}</span>
                                    </button>
                                )}
                            </For>
                        </div>
                    )}
                </Show>
            </div>
        </div>
    );
}

export default function PredictView(props: FormatViewProps) {
    return (
        <Show when={predict.is(props.step) ? props.step : null} keyed>
            {(step) => <Predict {...props} step={step} />}
        </Show>
    );
}
